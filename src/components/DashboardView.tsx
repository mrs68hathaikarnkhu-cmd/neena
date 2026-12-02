import React, { useMemo } from 'react';
import {
  Activity,
  ClipboardList,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ASSESSMENT_QUESTIONS,
  formatGenderLabel,
  formatThaiDateTime,
  getCriteriaById,
  parseQ1ToQ6Detail,
  RESULT_CRITERIA_LIST,
} from '../data/assessmentCriteria';
import {
  AssessmentLogRecord,
  MemberRecord,
  MemberSession,
} from '../types/health';
import { getRiskThemeClasses } from './RiskVisuals';

interface DashboardViewProps {
  members: MemberRecord[];
  logs: AssessmentLogRecord[];
  currentMember: MemberSession | null;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onStartAssessment: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  members,
  logs,
  currentMember,
  isLoading,
  onRefresh,
  onStartAssessment,
}) => {
  const analytics = useMemo(() => {
    const totalMembers = members.length;
    const totalAssessments = logs.length;

    const avgScore =
      totalAssessments > 0
        ? Number(
            (
              logs.reduce((sum, l) => sum + l.total_score, 0) /
              totalAssessments
            ).toFixed(1)
          )
        : 0;

    const avgUpper =
      totalAssessments > 0
        ? Number(
            (
              logs.reduce((sum, l) => sum + l.upper_gi_score, 0) /
              totalAssessments
            ).toFixed(1)
          )
        : 0;

    const avgLower =
      totalAssessments > 0
        ? Number(
            (
              logs.reduce((sum, l) => sum + l.lower_gi_score, 0) /
              totalAssessments
            ).toFixed(1)
          )
        : 0;

    const atRiskCount = logs.filter((l) => l.total_score >= 5).length;
    const atRiskPercent =
      totalAssessments > 0
        ? Math.round((atRiskCount / totalAssessments) * 100)
        : 0;

    const distribution = RESULT_CRITERIA_LIST.map((criteria) => {
      const count = logs.filter(
        (l) => l.criteria_id === criteria.criteria_id
      ).length;
      const percent =
        totalAssessments > 0
          ? Math.round((count / totalAssessments) * 100)
          : 0;
      return { criteria, count, percent };
    });

    // Mean score per question Q1-Q6
    const questionTotals = [0, 0, 0, 0, 0, 0];
    for (const l of logs) {
      const parsed = parseQ1ToQ6Detail(l.q1_to_q6_detail);
      for (let i = 0; i < 6; i++) {
        questionTotals[i] += parsed[i] || 0;
      }
    }
    const questionAverages = ASSESSMENT_QUESTIONS.map((q, idx) => ({
      question: q,
      avg:
        totalAssessments > 0
          ? Number((questionTotals[idx] / totalAssessments).toFixed(2))
          : 0,
    }));

    // Gender breakdown
    const genderCounts = {
      F: members.filter((m) => m.gender === 'F').length,
      M: members.filter((m) => m.gender === 'M').length,
      O: members.filter((m) => m.gender === 'O').length,
    };
    const avgAge =
      totalMembers > 0
        ? Math.round(
            members.reduce((sum, m) => sum + (m.age || 0), 0) / totalMembers
          )
        : 0;

    return {
      totalMembers,
      totalAssessments,
      avgScore,
      avgUpper,
      avgLower,
      atRiskCount,
      atRiskPercent,
      distribution,
      questionAverages,
      genderCounts,
      avgAge,
    };
  }, [members, logs]);

  const memberLookup = useMemo(() => {
    const map = new Map<number, MemberRecord>();
    for (const m of members) {
      map.set(m.member_id, m);
    }
    return map;
  }, [members]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            แดชบอร์ดสถิติการประเมินสุขภาพระบบย่อยอาหาร
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            สรุปข้อมูลสถิติแบบเรียลไทม์จาก Google Sheets (ตาราง member และ
            ASSESSMENT_LOG)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            <span>อัปเดตสถิติ</span>
          </button>
          <button
            type="button"
            onClick={onStartAssessment}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>
              {currentMember ? 'ทำแบบประเมิน' : 'เข้าสู่ระบบเพื่อประเมิน'}
            </span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>สมาชิกที่ลงทะเบียน</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {analytics.totalMembers}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              คน
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            อายุเฉลี่ย{' '}
            <span className="font-mono tabular-nums">
              {analytics.avgAge || '-'}
            </span>{' '}
            ปี
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>จำนวนครั้งที่เข้าประเมิน</span>
            <ClipboardList className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {analytics.totalAssessments}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              ครั้ง
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            บันทึกลง Google Sheets แล้ว
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>คะแนนความเสี่ยงเฉลี่ย</span>
            <Activity className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {analytics.avgScore}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              / 18
            </span>
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-500">
            ส่วนบน {analytics.avgUpper} · ส่วนล่าง {analytics.avgLower}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>กลุ่มเริ่มเสี่ยงขึ้นไป (≥5 คะแนน)</span>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {analytics.atRiskPercent}%{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              ({analytics.atRiskCount} ครั้ง)
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            ควรติดตามและปรับพฤติกรรม
          </div>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Risk Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h3 className="text-sm font-semibold text-slate-900">
            สัดส่วนระดับความเสี่ยงสุขภาพ (4 ระดับ)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            จำแนกตามเกณฑ์คะแนนรวม 0–4, 5–9, 10–14 และ 15–18 คะแนน
          </p>

          <div className="mt-5 space-y-4">
            {analytics.distribution.map(({ criteria, count, percent }) => {
              const theme = getRiskThemeClasses(criteria.color_key);
              return (
                <div key={criteria.criteria_id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-800">
                      <span aria-hidden="true">{criteria.emoji}</span>
                      <span>
                        {criteria.short_label} ({criteria.min_score}–
                        {criteria.max_score})
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-700">
                      {count} ครั้ง ({percent}%)
                    </div>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Member Gender Summary */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h4 className="text-xs font-semibold text-slate-700">
              ข้อมูลประชากรสมาชิก (member)
            </h4>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-xs text-slate-500">หญิง (F)</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                  {analytics.genderCounts.F}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-xs text-slate-500">ชาย (M)</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                  {analytics.genderCounts.M}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-xs text-slate-500">อื่นๆ (O)</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900">
                  {analytics.genderCounts.O}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Symptom Severity Averages Q1-Q6 */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h3 className="text-sm font-semibold text-slate-900">
            ค่าเฉลี่ยความรุนแรงอาการรายข้อ (Q1–Q6)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            คะแนนเฉลี่ยรายข้อจากคะแนนเต็ม 3.00 เพื่อวิเคราะห์อาการที่พบบ่อย
          </p>

          <div className="mt-5 space-y-4">
            {analytics.questionAverages.map(({ question, avg }) => {
              const pct = Math.round((avg / 3) * 100);
              return (
                <div key={question.question_id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {question.question_id}. {question.title}
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-slate-700">
                      {avg.toFixed(2)} / 3.00
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        question.category === 'upper'
                          ? 'bg-teal-600'
                          : 'bg-sky-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" />
              อาการทางเดินอาหารส่วนบน (Q1–Q3)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />
              อาการทางเดินอาหารส่วนล่าง (Q4–Q6)
            </span>
          </div>
        </div>
      </div>

      {/* Recent Assessments Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-sm font-semibold text-slate-900">
            รายการเข้าประเมินล่าสุดในระบบ (10 รายการล่าสุด)
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-400">
            ทั้งหมด {logs.length} รายการ
          </span>
        </div>

        {isLoading && logs.length === 0 ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 w-full animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            ยังไม่มีข้อมูลการประเมินใน Google Sheets
            เริ่มต้นสมัครสมาชิกและทำแบบประเมินแรกได้เลย
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th className="px-6 py-3 font-medium">รหัส</th>
                  <th className="px-4 py-3 font-medium">ผู้ทำแบบประเมิน</th>
                  <th className="px-4 py-3 font-medium">วัน-เวลา</th>
                  <th className="px-4 py-3 text-right font-medium">ส่วนบน</th>
                  <th className="px-4 py-3 text-right font-medium">ส่วนล่าง</th>
                  <th className="px-4 py-3 text-right font-medium">รวม</th>
                  <th className="px-6 py-3 font-medium">ระดับความเสี่ยง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.slice(0, 10).map((log) => {
                  const m = memberLookup.get(log.member_id);
                  const criteria = getCriteriaById(log.criteria_id);
                  const theme = getRiskThemeClasses(criteria.color_key);
                  const isMine = currentMember?.member_id === log.member_id;

                  return (
                    <tr
                      key={log.log_id}
                      className={isMine ? 'bg-teal-50/40' : 'hover:bg-slate-50/70'}
                    >
                      <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-500">
                        #{log.log_id}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-800">
                        <span className="font-medium">
                          {m ? m.full_name : `สมาชิก #${log.member_id}`}
                        </span>
                        {m && (
                          <span className="ml-1.5 text-slate-400">
                            · {formatGenderLabel(m.gender)}, {m.age} ปี
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {formatThaiDateTime(log.assessed_at)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {log.upper_gi_score}/9
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {log.lower_gi_score}/9
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                        {log.total_score}/18
                      </td>
                      <td className="px-6 py-3">
                        <span className={`text-xs font-medium ${theme.text}`}>
                          {criteria.emoji} {criteria.short_label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
