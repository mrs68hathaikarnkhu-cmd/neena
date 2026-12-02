import { useCallback, useEffect, useState } from 'react';
import { LogOut, Menu, UserCheck, X } from 'lucide-react';
import { AssessmentView } from './components/AssessmentView';
import { AuthPanel } from './components/AuthPanel';
import { DashboardView } from './components/DashboardView';
import { DatabaseInfoView } from './components/DatabaseInfoView';
import { GoogleWorkspaceGate } from './components/GoogleWorkspaceGate';
import { HistoryView } from './components/HistoryView';
import {
  getAccessToken,
  googleDirectOAuthSignIn,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
  UnauthorizedDomainError,
} from './services/googleAuth';
import {
  authenticateMember,
  createAndInitializeSpreadsheet,
  deleteAssessmentLog,
  ensureSpreadsheetSchema,
  extractSpreadsheetId,
  fetchAssessmentLogs,
  fetchMembers,
  findAppSpreadsheet,
  registerMember,
  saveAssessmentLog,
  SheetsAuthError,
} from './services/googleSheetsDb';
import {
  AssessmentCalculation,
  AssessmentLogRecord,
  GenderCode,
  MemberRecord,
  MemberSession,
  SpreadsheetConnection,
} from './types/health';

type ActiveTab = 'dashboard' | 'assessment' | 'history' | 'database' | 'auth';

export default function App() {
  const [isGoogleAuthed, setIsGoogleAuthed] = useState(false);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [isInitializingDb, setIsInitializingDb] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [unauthorizedHostname, setUnauthorizedHostname] = useState<
    string | null
  >(null);

  const [connection, setConnection] = useState<SpreadsheetConnection | null>(
    null
  );
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [logs, setLogs] = useState<AssessmentLogRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const [currentMember, setCurrentMember] = useState<MemberSession | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [postAuthTarget, setPostAuthTarget] =
    useState<ActiveTab>('assessment');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadAllSheetsData = useCallback(
    async (token: string, spreadsheetId: string) => {
      setIsLoadingData(true);
      setGlobalError(null);
      try {
        const [memberRows, logRows] = await Promise.all([
          fetchMembers(token, spreadsheetId),
          fetchAssessmentLogs(token, spreadsheetId),
        ]);
        setMembers(memberRows);
        setLogs(logRows);
      } catch (err) {
        if (err instanceof SheetsAuthError) {
          setIsGoogleAuthed(false);
          setGlobalError(err.message);
        } else {
          setGlobalError(
            err instanceof Error
              ? err.message
              : 'ไม่สามารถโหลดข้อมูลจาก Google Sheets ได้'
          );
        }
      } finally {
        setIsLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (_user, token, email) => {
        setIsGoogleAuthed(true);
        setGoogleEmail(email);
        if (connection) {
          loadAllSheetsData(token, connection.spreadsheetId);
        }
      },
      () => {
        setIsGoogleAuthed(false);
        setGoogleEmail(null);
      }
    );
    return () => unsubscribe();
  }, [connection, loadAllSheetsData]);

  const completeSignInWithToken = async (
    accessToken: string,
    email: string | null
  ) => {
    setIsGoogleAuthed(true);
    setGoogleEmail(email);
    setUnauthorizedHostname(null);

    setIsInitializingDb(true);
    try {
      const existing = await findAppSpreadsheet(accessToken);
      if (existing) {
        const verified = await ensureSpreadsheetSchema(
          accessToken,
          existing.spreadsheetId
        );
        setConnection(verified);
        await loadAllSheetsData(accessToken, verified.spreadsheetId);
      }
    } finally {
      setIsInitializingDb(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGlobalError(null);
    setUnauthorizedHostname(null);
    setIsSigningInGoogle(true);
    try {
      const { email, accessToken } = await googleSignIn();
      await completeSignInWithToken(accessToken, email);
    } catch (err) {
      if (err instanceof UnauthorizedDomainError) {
        setUnauthorizedHostname(err.hostname);
        setGlobalError(err.message);
      } else {
        setGlobalError(
          err instanceof Error
            ? err.message
            : 'การเข้าสู่ระบบ Google ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'
        );
      }
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleDirectGoogleSignIn = async () => {
    setGlobalError(null);
    setIsSigningInGoogle(true);
    try {
      const { email, accessToken } = await googleDirectOAuthSignIn();
      await completeSignInWithToken(accessToken, email);
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : 'การเชื่อมต่อ Google OAuth โดยตรงไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleCreateNewDatabase = async () => {
    const token = getAccessToken();
    if (!token) {
      setIsGoogleAuthed(false);
      throw new SheetsAuthError();
    }
    setIsInitializingDb(true);
    setGlobalError(null);
    try {
      const created = await createAndInitializeSpreadsheet(token);
      setConnection(created);
      await loadAllSheetsData(token, created.spreadsheetId);
    } finally {
      setIsInitializingDb(false);
    }
  };

  const handleConnectExistingSpreadsheet = async (inputIdOrUrl: string) => {
    const token = getAccessToken();
    if (!token) {
      setIsGoogleAuthed(false);
      throw new SheetsAuthError();
    }
    setIsInitializingDb(true);
    setGlobalError(null);
    try {
      const spreadsheetId = extractSpreadsheetId(inputIdOrUrl);
      const verified = await ensureSpreadsheetSchema(token, spreadsheetId);
      setConnection(verified);
      await loadAllSheetsData(token, verified.spreadsheetId);
    } finally {
      setIsInitializingDb(false);
    }
  };

  const handleGoogleLogout = async () => {
    await googleLogout();
    setIsGoogleAuthed(false);
    setGoogleEmail(null);
    setConnection(null);
    setCurrentMember(null);
    setMembers([]);
    setLogs([]);
    setActiveTab('dashboard');
  };

  const handleRefreshData = async () => {
    const token = getAccessToken();
    if (!token || !connection) {
      setIsGoogleAuthed(false);
      return;
    }
    await loadAllSheetsData(token, connection.spreadsheetId);
  };

  const handleMemberLogin = async (username: string, password: string) => {
    const token = getAccessToken();
    if (!token || !connection) {
      setIsGoogleAuthed(false);
      throw new SheetsAuthError();
    }
    const session = await authenticateMember(
      token,
      connection.spreadsheetId,
      username,
      password
    );
    setCurrentMember(session);
    await loadAllSheetsData(token, connection.spreadsheetId);
    setActiveTab(postAuthTarget);
    return session;
  };

  const handleMemberRegister = async (input: {
    username: string;
    password: string;
    full_name: string;
    gender: GenderCode;
    age: number;
  }) => {
    const token = getAccessToken();
    if (!token || !connection) {
      setIsGoogleAuthed(false);
      throw new SheetsAuthError();
    }
    const session = await registerMember(token, connection.spreadsheetId, input);
    setCurrentMember(session);
    await loadAllSheetsData(token, connection.spreadsheetId);
    setActiveTab(postAuthTarget);
    return session;
  };

  const handleMemberLogout = () => {
    setCurrentMember(null);
    setActiveTab('dashboard');
    setMobileMenuOpen(false);
  };

  const handleSubmitAssessment = async (
    calculation: AssessmentCalculation
  ): Promise<AssessmentLogRecord> => {
    const token = getAccessToken();
    if (!token || !connection) {
      setIsGoogleAuthed(false);
      throw new SheetsAuthError();
    }
    if (!currentMember) {
      throw new Error('กรุณาเข้าสู่ระบบสมาชิกก่อนส่งแบบประเมิน');
    }

    const saved = await saveAssessmentLog(token, connection.spreadsheetId, {
      member_id: currentMember.member_id,
      criteria_id: calculation.criteria.criteria_id,
      q1_to_q6_detail: calculation.q1_to_q6_detail,
      upper_gi_score: calculation.upper_gi_score,
      lower_gi_score: calculation.lower_gi_score,
      total_score: calculation.total_score,
      risk_status: calculation.criteria.risk_status,
    });

    await loadAllSheetsData(token, connection.spreadsheetId);
    return saved;
  };

  const handleDeleteLog = async (logId: number) => {
    const token = getAccessToken();
    if (!token || !connection) {
      setIsGoogleAuthed(false);
      throw new SheetsAuthError();
    }
    await deleteAssessmentLog(token, connection.spreadsheetId, logId);
    await loadAllSheetsData(token, connection.spreadsheetId);
  };

  const navigateTo = (tab: ActiveTab) => {
    if ((tab === 'assessment' || tab === 'history') && !currentMember) {
      setPostAuthTarget(tab);
      setActiveTab('auth');
    } else {
      setActiveTab(tab);
    }
    setMobileMenuOpen(false);
  };

  const isReady = isGoogleAuthed && connection !== null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Bar (Strict 1-row, 3-zone contract) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-left font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            ระบบประเมินสุขภาพระบบย่อยอาหาร
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          {isReady && (
            <nav
              aria-label="เมนูหลัก"
              className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
            >
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'dashboard'
                    ? 'border-b-2 border-teal-700 text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                แดชบอร์ด
              </button>
              <button
                type="button"
                onClick={() => navigateTo('assessment')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'assessment'
                    ? 'border-b-2 border-teal-700 text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                ทำแบบประเมิน
              </button>
              <button
                type="button"
                onClick={() => navigateTo('history')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'history'
                    ? 'border-b-2 border-teal-700 text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                ประวัติของฉัน
              </button>
              <button
                type="button"
                onClick={() => navigateTo('database')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'database'
                    ? 'border-b-2 border-teal-700 text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                ฐานข้อมูลชีต
              </button>
            </nav>
          )}

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {isReady ? (
              currentMember ? (
                <div className="hidden items-center gap-3 md:flex">
                  <span className="max-w-[140px] truncate text-xs font-medium text-slate-600">
                    {currentMember.full_name}
                  </span>
                  <button
                    type="button"
                    onClick={handleMemberLogout}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPostAuthTarget('assessment');
                    setActiveTab('auth');
                  }}
                  className="hidden min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-800 md:inline-flex whitespace-nowrap shrink-0"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>เข้าสู่ระบบสมาชิก</span>
                </button>
              )
            ) : (
              !isGoogleAuthed && (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningInGoogle}
                  className="min-h-[38px] rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isSigningInGoogle ? 'กำลังเชื่อมต่อ...' : 'เชื่อมต่อ Google'}
                </button>
              )
            )}

            {/* Mobile Menu Toggle */}
            {isReady && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
                aria-label="เปิดเมนู"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isReady && mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col space-y-1">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                  activeTab === 'dashboard'
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-700'
                }`}
              >
                แดชบอร์ดสถิติ
              </button>
              <button
                type="button"
                onClick={() => navigateTo('assessment')}
                className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                  activeTab === 'assessment'
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-700'
                }`}
              >
                ทำแบบประเมินสุขภาพ
              </button>
              <button
                type="button"
                onClick={() => navigateTo('history')}
                className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                  activeTab === 'history'
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-700'
                }`}
              >
                ประวัติของฉัน
              </button>
              <button
                type="button"
                onClick={() => navigateTo('database')}
                className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                  activeTab === 'database'
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-700'
                }`}
              >
                ฐานข้อมูล Google Sheets
              </button>

              <div className="mt-2 border-t border-slate-100 pt-2">
                {currentMember ? (
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-xs font-medium text-slate-600">
                      สมาชิก: {currentMember.full_name}
                    </span>
                    <button
                      type="button"
                      onClick={handleMemberLogout}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-rose-600"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPostAuthTarget('assessment');
                      setActiveTab('auth');
                      setMobileMenuOpen(false);
                    }}
                    className="min-h-[44px] w-full rounded-lg bg-teal-700 px-4 text-sm font-medium text-white"
                  >
                    เข้าสู่ระบบ / สมัครสมาชิก
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {!isReady ? (
          <GoogleWorkspaceGate
            isGoogleAuthed={isGoogleAuthed}
            googleEmail={googleEmail}
            isSigningIn={isSigningInGoogle}
            isInitializingDb={isInitializingDb}
            errorMessage={globalError}
            unauthorizedHostname={unauthorizedHostname}
            onGoogleSignIn={handleGoogleSignIn}
            onDirectGoogleSignIn={handleDirectGoogleSignIn}
            onCreateNewDatabase={handleCreateNewDatabase}
            onConnectExistingSpreadsheet={handleConnectExistingSpreadsheet}
            onGoogleLogout={handleGoogleLogout}
          />
        ) : (
          <div className="px-4 py-6 sm:px-6 sm:py-8">
            {globalError && (
              <div className="mx-auto mb-6 max-w-6xl rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {globalError}
              </div>
            )}

            {activeTab === 'dashboard' && (
              <DashboardView
                members={members}
                logs={logs}
                currentMember={currentMember}
                isLoading={isLoadingData}
                onRefresh={handleRefreshData}
                onStartAssessment={() => navigateTo('assessment')}
              />
            )}

            {activeTab === 'auth' && (
              <div className="space-y-4">
                <div className="mx-auto max-w-md rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-xs leading-relaxed text-teal-900">
                  เข้าสู่ระบบสมาชิกหรือสมัครสมาชิกใหม่เพื่อทำแบบประเมินสุขภาพระบบย่อยอาหาร
                  และบันทึกผลลงในตาราง <span className="font-mono">member</span>{' '}
                  และ <span className="font-mono">ASSESSMENT_LOG</span> บน Google Sheets
                </div>
                <AuthPanel
                  onLogin={handleMemberLogin}
                  onRegister={handleMemberRegister}
                />
              </div>
            )}

            {activeTab === 'assessment' && currentMember && (
              <AssessmentView
                member={currentMember}
                onSubmitAssessment={handleSubmitAssessment}
                onNavigate={(tab) => navigateTo(tab)}
              />
            )}

            {activeTab === 'history' && currentMember && (
              <HistoryView
                member={currentMember}
                logs={logs}
                isLoading={isLoadingData}
                onRefresh={handleRefreshData}
                onDeleteLog={handleDeleteLog}
                onStartAssessment={() => navigateTo('assessment')}
              />
            )}

            {activeTab === 'database' && connection && (
              <DatabaseInfoView
                connection={connection}
                googleEmail={googleEmail}
                members={members}
                logs={logs}
                isLoading={isLoadingData}
                onRefresh={handleRefreshData}
                onDisconnectSpreadsheet={() => setConnection(null)}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer with Required Student Names & IDs */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs text-slate-600 sm:flex-row sm:px-6 sm:text-left">
          <div>
            <div className="font-semibold text-slate-800">
              พัฒนาโดย นางสาวหทัยกาญจน์ ขันกสิกรณ์ (รหัสนักศึกษา 68208103042)
              และ นางสาวปุณยาพร หลงเด็น (รหัสนักศึกษา 68208103025)
            </div>
            <div className="mt-1 text-slate-500">
              ระบบประเมินสุขภาพระบบย่อยอาหาร · ฐานข้อมูล Google Sheets
            </div>
          </div>

          <div className="flex items-center gap-3 text-slate-500 shrink-0">
            <a
              href="https://hed.hss.moph.go.th/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-teal-700 hover:underline"
            >
              อ้างอิงแนวทางแบบประเมิน (กรมสนับสนุนบริการสุขภาพ)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
