import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';
import { GenderCode, MemberSession } from '../types/health';

interface AuthPanelProps {
  onLogin: (username: string, password: string) => Promise<MemberSession>;
  onRegister: (input: {
    username: string;
    password: string;
    full_name: string;
    gender: GenderCode;
    age: number;
  }) => Promise<MemberSession>;
}

export const AuthPanel: React.FC<AuthPanelProps> = ({
  onLogin,
  onRegister,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regGender, setRegGender] = useState<GenderCode>('F');
  const [regAge, setRegAge] = useState('');

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setErrorMsg(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!loginUsername.trim() || !loginPassword) {
      setErrorMsg('กรุณากรอกชื่อผู้ใช้งานและรหัสผ่านให้ครบถ้วน');
      return;
    }

    setSubmitting(true);
    try {
      await onLogin(loginUsername.trim(), loginPassword);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = regUsername.trim();
    const cleanName = regFullName.trim();
    const parsedAge = Number.parseInt(regAge, 10);

    if (!cleanUser || !regPassword || !regConfirmPassword || !cleanName || !regAge) {
      setErrorMsg('กรุณากรอกข้อมูลการสมัครสมาชิกให้ครบทุกช่อง');
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{4,30}$/.test(cleanUser)) {
      setErrorMsg(
        'ชื่อผู้ใช้งานต้องยาว 4–30 ตัวอักษร และใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข หรือ _ . -'
      );
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    if (cleanName.length < 2) {
      setErrorMsg('กรุณากรอกชื่อ-นามสกุลให้ถูกต้อง');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 10 || parsedAge > 120) {
      setErrorMsg('กรุณากรอกอายุเป็นตัวเลขระหว่าง 10–120 ปี');
      return;
    }

    setSubmitting(true);
    try {
      await onRegister({
        username: cleanUser,
        password: regPassword,
        full_name: cleanName,
        gender: regGender,
        age: parsedAge,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="text-center">
          <h2 className="text-xl font-bold text-slate-900">
            {mode === 'login' ? 'เข้าสู่ระบบสมาชิก' : 'สมัครสมาชิกใหม่'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'login'
              ? 'ตรวจสอบผู้ใช้งานจากฐานข้อมูล Google Sheets (ตาราง member)'
              : 'บันทึกข้อมูลสมาชิกใหม่ลง Google Sheets พร้อมเข้ารหัสรหัสผ่านอัตโนมัติ'}
          </p>
        </div>

        {/* Segmented Mode Switcher */}
        <div
          className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            สมัครสมาชิก
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700"
          >
            {errorMsg}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-slate-700"
              >
                ชื่อผู้ใช้งาน (Username)
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="กรอกชื่อผู้ใช้งาน"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700"
              >
                รหัสผ่าน (Password)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white py-2 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'กำลังตรวจสอบข้อมูล...' : 'เข้าสู่ระบบ'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="reg-username"
                className="block text-xs font-medium text-slate-700"
              >
                ชื่อผู้ใช้งาน (Username) <span className="text-rose-600">*</span>
              </label>
              <input
                id="reg-username"
                type="text"
                autoComplete="username"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="เช่น hathaikarn01 (ภาษาอังกฤษ/ตัวเลข 4+ ตัว)"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-fullname"
                className="block text-xs font-medium text-slate-700"
              >
                ชื่อ - นามสกุล <span className="text-rose-600">*</span>
              </label>
              <input
                id="reg-fullname"
                type="text"
                autoComplete="name"
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                placeholder="เช่น นางสาวสมใจ รักสุขภาพ"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="reg-gender"
                  className="block text-xs font-medium text-slate-700"
                >
                  เพศ <span className="text-rose-600">*</span>
                </label>
                <select
                  id="reg-gender"
                  value={regGender}
                  onChange={(e) => setRegGender(e.target.value as GenderCode)}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="F">หญิง (F)</option>
                  <option value="M">ชาย (M)</option>
                  <option value="O">อื่นๆ (O)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-age"
                  className="block text-xs font-medium text-slate-700"
                >
                  อายุ (ปี) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="reg-age"
                  type="number"
                  min={10}
                  max={120}
                  value={regAge}
                  onChange={(e) => setRegAge(e.target.value)}
                  placeholder="เช่น 21"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium text-slate-700"
              >
                รหัสผ่าน (อย่างน้อย 6 ตัวอักษร){' '}
                <span className="text-rose-600">*</span>
              </label>
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="ตั้งรหัสผ่าน"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-xs font-medium text-slate-700"
              >
                ยืนยันรหัสผ่าน <span className="text-rose-600">*</span>
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                placeholder="พิมพ์รหัสผ่านซ้ำอีกครั้ง"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {submitting
                  ? 'กำลังบันทึกข้อมูลลง Google Sheets...'
                  : 'สมัครสมาชิกและเข้าสู่ระบบ'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
