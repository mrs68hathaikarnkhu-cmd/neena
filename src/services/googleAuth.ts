import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const OAUTH_CLIENT_ID =
  (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '';

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GisTokenResponse) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => GisTokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
// Access token is cached strictly in memory (never localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let isDirectGisSession = false;
let gisScriptPromise: Promise<void> | null = null;

export function preloadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('ไม่สามารถโหลด Google Identity Services ได้')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('ไม่สามารถโหลด Google Identity Services ได้'));
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export class UnauthorizedDomainError extends Error {
  public readonly hostname: string;
  constructor(hostname: string) {
    super(
      `โดเมน "${hostname}" ยังไม่ได้รับอนุญาตใน Firebase Auth (auth/unauthorized-domain)`
    );
    this.name = 'UnauthorizedDomainError';
    this.hostname = hostname;
  }
}

export function initGoogleAuth(
  onAuthSuccess?: (user: User | null, token: string, email: string | null) => void,
  onAuthFailure?: () => void
) {
  // Preload GIS script silently so fallback direct OAuth can open synchronously on click
  preloadGoogleIdentityScript().catch(() => {
    // Ignore preload network issues until user attempts direct sign-in
  });

  return onAuthStateChanged(auth, (user: User | null) => {
    if (isDirectGisSession && cachedAccessToken) {
      onAuthSuccess?.(null, cachedAccessToken, null);
      return;
    }

    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken, user.email);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else if (!isDirectGisSession) {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function googleSignIn(): Promise<{
  user: User | null;
  email: string | null;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'ไม่สามารถรับสิทธิ์เข้าถึง Google Sheets ได้ กรุณาลองใหม่อีกครั้ง'
      );
    }
    cachedAccessToken = credential.accessToken;
    isDirectGisSession = false;
    return {
      user: result.user,
      email: result.user.email,
      accessToken: cachedAccessToken,
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/unauthorized-domain') {
      const hostname =
        typeof window !== 'undefined' ? window.location.hostname : '';
      throw new UnauthorizedDomainError(hostname);
    }
    if (code === 'auth/popup-closed-by-user') {
      throw new Error('ยกเลิกการเข้าสู่ระบบก่อนเสร็จสมบูรณ์ กรุณาลองใหม่อีกครั้ง');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาต Pop-up สำหรับเว็บไซต์นี้แล้วลองใหม่'
      );
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export async function googleDirectOAuthSignIn(): Promise<{
  user: null;
  email: string | null;
  accessToken: string;
}> {
  if (!OAUTH_CLIENT_ID) {
    throw new Error('ไม่พบการตั้งค่า OAuth Client ID ในระบบ');
  }

  await preloadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('ไม่สามารถเริ่มต้น Google Identity Services ได้');
  }

  return new Promise((resolve, reject) => {
    try {
      const client = oauth2.initTokenClient({
        client_id: OAUTH_CLIENT_ID,
        scope: SCOPES.join(' '),
        callback: (response: GisTokenResponse) => {
          if (response.error || !response.access_token) {
            reject(
              new Error(
                response.error_description ||
                  response.error ||
                  'ไม่สามารถรับสิทธิ์เข้าถึง Google Sheets ได้'
              )
            );
            return;
          }
          cachedAccessToken = response.access_token;
          isDirectGisSession = true;
          resolve({
            user: null,
            email: null,
            accessToken: response.access_token,
          });
        },
        error_callback: (err) => {
          if (err?.type === 'popup_closed') {
            reject(new Error('ยกเลิกหน้าต่างเข้าสู่ระบบ Google'));
          } else if (err?.type === 'popup_failed_to_open') {
            reject(
              new Error(
                'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาต Pop-up แล้วลองใหม่อีกครั้ง'
              )
            );
          } else {
            reject(
              new Error(err?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ Google OAuth')
            );
          }
        },
      });

      client.requestAccessToken({ prompt: 'consent select_account' });
    } catch (err) {
      reject(err);
    }
  });
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export async function googleLogout(): Promise<void> {
  const tokenToRevoke = cachedAccessToken;
  cachedAccessToken = null;
  isDirectGisSession = false;

  if (tokenToRevoke && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(tokenToRevoke);
    } catch {
      // Ignore revoke failures on sign out
    }
  }
  await auth.signOut();
}
