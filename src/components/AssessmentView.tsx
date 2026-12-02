import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  History,
  LayoutDashboard,
  RotateCcw,
} from 'lucide-react';
import {
  ASSESSMENT_QUESTIONS,
  calculateAssessment,
  formatGenderLabel,
  SCORE_OPTIONS,
} from '../data/assessmentCriteria';
import {
  AssessmentCalculation,
  AssessmentLogRecord,
  MemberSession,
} from '../types/health';
import { getRiskThemeClasses, ScoreGauge } from './RiskVisuals';

interface AssessmentViewProps {
  member: MemberSession;
  onSubmitAssessment: (
    calculation: AssessmentCalculation
  ) => Promise<AssessmentLogRecord>;
  onNavigate: (tab: 'dashboard' | 'history') => void;
}

export const AssessmentView: React.FC<AssessmentViewProps> = ({
  member,
  onSubmitAssessment,
  onNavigate,
}) => {
  const [answers, setAnswers] = useState<Record<number, number | undefined>>({});
  const [missingIds, setMissingIds] = useState<number[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedResult, setSavedResult] = useState<{
    log: AssessmentLogRecord;
    calc: AssessmentCalculation;
  } | null>(null);

  const answeredCount = ASSESSMENT_QUESTIONS.filter(
    (q) => answers[q.question_id] !== undefined
  ).length;
  const progressPercent = Math.round(
    (answeredCount / ASSESSMENT_QUESTIONS.length) * 100
  );

  const handleSelectAnswer = (questionId: number, score: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: score }));
    setMissingIds((prev) => prev.filter((id) => id !== questionId));
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const check = calculateAssessment(answers);
    if (!check.valid) {
      setMissingIds(check.missingIds);
      setSubmitError(
        `กรุณาตอบแบบประเมินให้ครบทั้ง 6 ข้อ (ยังไม่ได้ตอบข้อที่ ${check.missingIds.join(', ')})`
      );
      const firstMissingEl = document.getElementById(
        `question-card-${check.missingIds[0]}`
      );
      firstMissingEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSaving(true);
    try {
      const log = await onSubmitAssessment(check.result);
      setSavedResult({ log, calc: check.result });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'เกิดข้อผิดพลาดในการบันทึกผลลง Google Sheets กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setMissingIds([]);
    setSubmitError(null);
    setSavedResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (savedResult) {
    const { calc, log } = savedResult;
    const theme = getRiskThemeClasses(calc.criteria.color_key);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-800">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              บันทึกผลการประเมินรหัส{' '}
              <span className="font-mono font-semibold tabular-nums">
                #{log.log_id}
              </span>{' '}
              ลงใน Google Sheets (ASSESSMENT_LOG) เรียบร้อยแล้ว
            </span>
          </div>
          <span className="text-xs text-emerald-700">
            ผู้ประเมิน: {member.full_name}
          </span>
        </div>

        {/* Main Result Card */}
        <div className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center border-b border-slate-100 pb-6 lg:col-span-5 lg:border-r lg:border-b-0 lg:pr-6 lg:pb-0">
            <ScoreGauge
              score={calc.total_score}
              maxScore={18}
              colorKey={calc.criteria.color_key}
              emoji={calc.criteria.emoji}
            />
          </div>

          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="text-xs font-medium text-slate-500">
                ผลการแปลคะแนนอัตโนมัติ · ระดับที่{' '}
                <span className="font-mono tabular-nums">
                  {calc.criteria.criteria_id}
                </span>{' '}
                / 4
              </div>

              <div
                className={`mt-2.5 inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold ${theme.bgSoft} ${theme.border} ${theme.text}`}
              >
                <span aria-hidden="true">{calc.criteria.emoji}</span>
                <span>{calc.criteria.risk_status}</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {calc.criteria.summary}
              </p>

              {/* Upper vs Lower GI breakdown */}
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      อาการส่วนบน (ข้อ 1–3)
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {calc.upper_gi_score} / 9
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all duration-500"
                      style={{ width: `${(calc.upper_gi_score / 9) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      อาการส่วนล่าง (ข้อ 4–6)
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {calc.lower_gi_score} / 9
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-600 transition-all duration-500"
                      style={{ width: `${(calc.lower_gi_score / 9) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={handleReset}
                className="flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>ทำแบบประเมินอีกครั้ง</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
              >
                <History className="h-4 w-4" />
                <span>ดูประวัติของฉัน</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>ดูแดชบอร์ดสถิติ</span>
              </button>
            </div>
          </div>
        </div>

        {/* Recommendations & Per-Question Summary */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h3 className="text-base font-semibold text-slate-900">
              คำแนะนำในการดูแลสุขภาพเบื้องต้นตามระดับคะแนน
            </h3>
            <ul className="mt-4 space-y-3">
              {calc.criteria.recommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm leading-relaxed text-slate-700"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 font-mono text-xs font-semibold tabular-nums text-teal-700">
                    {idx + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h3 className="text-base font-semibold text-slate-900">
              รายละเอียดคะแนนรายข้อ (Q1–Q6)
            </h3>
            <div className="mt-4 divide-y divide-slate-100">
              {ASSESSMENT_QUESTIONS.map((q, index) => {
                const score = calc.answers[index] ?? 0;
                const option = SCORE_OPTIONS.find((o) => o.score === score);
                return (
                  <div
                    key={q.question_id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-800">
                        {q.question_id}. {q.title}
                      </div>
                      <div className="text-slate-500">{option?.label}</div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {score} / 3
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const upperQuestions = ASSESSMENT_QUESTIONS.filter(
    (q) => q.category === 'upper'
  );
  const lowerQuestions = ASSESSMENT_QUESTIONS.filter(
    (q) => q.category === 'lower'
  );

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6" noValidate>
      {/* Assessment Header & Progress */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              แบบประเมินสุขภาพระบบย่อยอาหาร (6 ข้อ)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              ผู้รับการประเมิน: {member.full_name} · เพศ
              {formatGenderLabel(member.gender)} · อายุ{' '}
              <span className="font-mono tabular-nums">{member.age}</span> ปี ·
              รหัสสมาชิก{' '}
              <span className="font-mono tabular-nums">#{member.member_id}</span>
            </p>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <div className="font-mono text-sm font-semibold tabular-nums text-teal-700">
              ตอบแล้ว {answeredCount} / {ASSESSMENT_QUESTIONS.length} ข้อ (
              {progressPercent}%)
            </div>
            <div className="mt-1.5 h-2 w-44 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
          คำชี้แจง: โปรดเลือกระดับความถี่ของอาการที่เกิดขึ้นกับคุณในช่วง 1 เดือนที่ผ่านมา
          (0 = ไม่เคยมีอาการเลย, 1 = 1–3 วัน/เดือน, 2 = 1–2 วัน/สัปดาห์, 3 = มากกว่า 3 วัน/สัปดาห์)
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Group 1: Upper GI */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="text-sm font-semibold text-slate-900">
            ส่วนที่ 1: อาการทางเดินอาหารส่วนบน (ข้อ 1–3 · คะแนนเต็ม 9)
          </h3>
        </div>

        {upperQuestions.map((q) => {
          const isMissing = missingIds.includes(q.question_id);
          const selectedScore = answers[q.question_id];

          return (
            <div
              key={q.question_id}
              id={`question-card-${q.question_id}`}
              className={`rounded-xl border bg-white p-5 sm:p-6 transition-colors ${
                isMissing
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-teal-700">
                    ข้อที่ {q.question_id} · {q.title}
                  </div>
                  <p className="mt-1 text-base font-medium text-slate-900">
                    {q.question_text}
                  </p>
                </div>
                {isMissing && (
                  <span className="shrink-0 text-xs font-medium text-rose-600">
                    กรุณาเลือกคำตอบ
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {SCORE_OPTIONS.map((opt) => {
                  const active = selectedScore === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => handleSelectAnswer(q.question_id, opt.score)}
                      aria-pressed={active}
                      className={`flex min-h-[60px] flex-col justify-between rounded-lg border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-teal-600 ${
                        active
                          ? 'border-teal-600 bg-teal-50/80 text-teal-950 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">
                          {opt.label}
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            active ? 'text-teal-700' : 'text-slate-400'
                          }`}
                        >
                          {opt.score}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {opt.frequency}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Group 2: Lower GI */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="text-sm font-semibold text-slate-900">
            ส่วนที่ 2: อาการทางเดินอาหารส่วนล่างและอาการร่วม (ข้อ 4–6 · คะแนนเต็ม 9)
          </h3>
        </div>

        {lowerQuestions.map((q) => {
          const isMissing = missingIds.includes(q.question_id);
          const selectedScore = answers[q.question_id];

          return (
            <div
              key={q.question_id}
              id={`question-card-${q.question_id}`}
              className={`rounded-xl border bg-white p-5 sm:p-6 transition-colors ${
                isMissing
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-sky-700">
                    ข้อที่ {q.question_id} · {q.title}
                  </div>
                  <p className="mt-1 text-base font-medium text-slate-900">
                    {q.question_text}
                  </p>
                </div>
                {isMissing && (
                  <span className="shrink-0 text-xs font-medium text-rose-600">
                    กรุณาเลือกคำตอบ
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {SCORE_OPTIONS.map((opt) => {
                  const active = selectedScore === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => handleSelectAnswer(q.question_id, opt.score)}
                      aria-pressed={active}
                      className={`flex min-h-[60px] flex-col justify-between rounded-lg border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-teal-600 ${
                        active
                          ? 'border-teal-600 bg-teal-50/80 text-teal-950 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">
                          {opt.label}
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            active ? 'text-teal-700' : 'text-slate-400'
                          }`}
                        >
                          {opt.score}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {opt.frequency}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Submit Bar */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row">
        <div className="text-xs text-slate-500">
          เมื่อกดส่งระบบจะคำนวณคะแนน แปลผลความเสี่ยง 4 ระดับ และบันทึกลง Google Sheets อัตโนมัติ
        </div>
        <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
          <button
            type="button"
            onClick={handleReset}
            disabled={isSaving}
            className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            ล้างคำตอบ
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>
              {isSaving ? 'กำลังคำนวณและบันทึก...' : 'ส่งแบบประเมินและแปลผล'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
};
