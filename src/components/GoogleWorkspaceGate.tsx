import React, { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { FIREBASE_PROJECT_ID } from '../services/googleAuth';
import { ConfirmDialog } from './ConfirmDialog';

interface GoogleWorkspaceGateProps {
  isGoogleAuthed: boolean;
  googleEmail: string | null;
  isSigningIn: boolean;
  isInitializingDb: boolean;
  errorMessage: string | null;
  unauthorizedHostname: string | null;
  onGoogleSignIn: () => void;
  onDirectGoogleSignIn: () => void;
  onCreateNewDatabase: () => Promise<void>;
  onConnectExistingSpreadsheet: (inputIdOrUrl: string) => Promise<void>;
  onGoogleLogout: () => Promise<void>;
}

export const GoogleWorkspaceGate: React.FC<GoogleWorkspaceGateProps> = ({
  isGoogleAuthed,
  googleEmail,
  isSigningIn,
  isInitializingDb,
  errorMessage,
  unauthorizedHostname,
  onGoogleSignIn,
  onDirectGoogleSignIn,
  onCreateNewDatabase,
  onConnectExistingSpreadsheet,
  onGoogleLogout,
}) => {
  const [sheetInput, setSheetInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const handleCopyDomain = async () => {
    if (!unauthorizedHostname) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHostname);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Clipboard fallback not needed if blocked
    }
  };

  const handleConnectExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!sheetInput.trim()) {
      setLocalError('กรุณาวางลิงก์ Google Sheets หรือรหัส Spreadsheet ID');
      return;
    }
    try {
      await onConnectExistingSpreadsheet(sheetInput);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อไฟล์ Google Sheets ได้'
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left: Clinical Introduction & Capabilities */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-wide text-teal-700">
              Digestive System Health Assessment · อ้างอิงแบบประเมิน ST-5 / THI-15
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              ระบบประเมินสุขภาพระบบย่อยอาหารออนไลน์
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              คัดกรองความเสี่ยงอาการทางเดินอาหารส่วนบน (ปวดลิ้นปี่ กรดไหลย้อน ท้องอืด)
              และส่วนล่าง (คลื่นไส้ ท้องผูก ท้องเสีย) จำนวน 6 ข้อ
              พร้อมคำนวณคะแนน แปลผลความเสี่ยง 4 ระดับ และบันทึกข้อมูลลงฐานข้อมูล Google Sheets
            </p>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h2 className="text-sm font-semibold text-slate-900">
                โครงสร้างระบบที่เชื่อมต่อกับ Google Sheets
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <div className="text-xs font-semibold text-slate-900">
                    01. ตารางสมาชิก (member)
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    จัดเก็บรหัสสมาชิก ชื่อผู้ใช้ รหัสผ่านแบบเข้ารหัส Hash ชื่อ-นามสกุล เพศ และอายุ
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3.5">
                  <div className="text-xs font-semibold text-slate-900">
                    02. ประวัติการประเมิน (ASSESSMENT_LOG)
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    บันทึกคำตอบรายข้อ Q1–Q6 คะแนนส่วนบน/ส่วนล่าง คะแนนรวม ระดับความเสี่ยง และเวลา
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700" />
            <span>
              ข้อมูลทั้งหมดจัดเก็บใน Google Sheets ของผู้ใช้งานโดยตรง รหัสผ่านสมาชิกถูกเข้ารหัส PBKDF2
            </span>
          </div>
        </div>

        {/* Right: Google OAuth & Spreadsheet Initialization */}
        <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-7 lg:col-span-5">
          {!isGoogleAuthed ? (
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <FileSpreadsheet className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                ขั้นตอนที่ 1: เชื่อมต่อ Google Sheets
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                เข้าสู่ระบบด้วยบัญชี Google เพื่ออนุญาตให้แอปสร้างและบันทึกข้อมูลลงใน Google Sheets ของคุณ
              </p>

              {(errorMessage || localError) && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700">
                  {errorMessage || localError}
                </div>
              )}

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button w-full"
                >
                  <div className="gsi-material-button-state" />
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'กำลังเข้าสู่ระบบ...' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>

                {unauthorizedHostname && (
                  <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-slate-700">
                    <div className="font-semibold text-amber-900">
                      ทางเลือกที่ 1: เชื่อมต่อ Google OAuth โดยตรง (แนะนำ)
                    </div>
                    <p className="leading-relaxed text-slate-600">
                      โดเมนนี้ยังไม่ได้เพิ่มในรายการ Authorized domains ของ Firebase
                      คุณสามารถกดปุ่มด้านล่างเพื่อขอสิทธิ์เข้าถึง Google Sheets โดยตรงได้เลย
                    </p>
                    <button
                      type="button"
                      onClick={onDirectGoogleSignIn}
                      disabled={isSigningIn}
                      className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                    >
                      <span>
                        {isSigningIn
                          ? 'กำลังเปิดหน้าต่าง Google...'
                          : 'เชื่อมต่อ Google Sheets โดยตรง'}
                      </span>
                    </button>

                    <div className="border-t border-amber-200/80 pt-2.5">
                      <div className="font-semibold text-slate-800">
                        ทางเลือกที่ 2: เพิ่มโดเมนใน Firebase Console
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <code className="flex-1 truncate rounded border border-amber-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-800">
                          {unauthorizedHostname}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyDomain}
                          className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-amber-100"
                        >
                          {copiedDomain ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>คัดลอกแล้ว</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>คัดลอก</span>
                            </>
                          )}
                        </button>
                      </div>
                      <a
                        href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 underline hover:text-teal-900"
                      >
                        <span>
                          เปิด Firebase Authentication → Settings → Authorized domains
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Database className="h-5 w-5" />
                </div>
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
                >
                  เปลี่ยนบัญชี Google
                </button>
              </div>

              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                ตั้งค่าฐานข้อมูล Google Sheets
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                เชื่อมต่อบัญชีแล้ว: {googleEmail || 'บัญชี Google'}
              </p>

              {(errorMessage || localError) && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {errorMessage || localError}
                </div>
              )}

              <div className="mt-5 space-y-4">
                <button
                  type="button"
                  onClick={() => setConfirmCreateOpen(true)}
                  disabled={isInitializingDb}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60"
                >
                  <PlusCircle className="h-4 w-4 shrink-0" />
                  <span>
                    {isInitializingDb
                      ? 'กำลังสร้างไฟล์ Google Sheets...'
                      : 'สร้างฐานข้อมูล Google Sheets อัตโนมัติ'}
                  </span>
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="mx-3 shrink text-xs text-slate-400">
                    หรือเชื่อมต่อไฟล์เดิม
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <form onSubmit={handleConnectExisting} className="space-y-2.5">
                  <label
                    htmlFor="sheet-id-input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    ลิงก์ Google Sheets หรือ Spreadsheet ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="sheet-id-input"
                      type="text"
                      value={sheetInput}
                      onChange={(e) => setSheetInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isInitializingDb}
                      className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>เชื่อมต่อ</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmCreateOpen}
        title="สร้างฐานข้อมูล Google Sheets ใหม่?"
        description="ระบบจะสร้างสเปรดชีตชื่อ DigestiveHealth_Database ใน Google Drive ของคุณ พร้อมสร้าง 4 ตารางอัตโนมัติ (member, ASSESSMENT_LOG, QUESTIONS, RESULT_CRITERIA)"
        confirmLabel="สร้างฐานข้อมูล"
        cancelLabel="ยกเลิก"
        loading={isInitializingDb}
        onCancel={() => setConfirmCreateOpen(false)}
        onConfirm={async () => {
          setLocalError(null);
          try {
            await onCreateNewDatabase();
            setConfirmCreateOpen(false);
          } catch (err) {
            setConfirmCreateOpen(false);
            setLocalError(
              err instanceof Error ? err.message : 'ไม่สามารถสร้างไฟล์ได้'
            );
          }
        }}
      />
    </div>
  );
};
