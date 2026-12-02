import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Eye,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASSESSMENT_QUESTIONS,
  formatThaiDateTime,
  getCriteriaById,
  parseQ1ToQ6Detail,
  RESULT_CRITERIA_LIST,
  SCORE_OPTIONS,
} from '../data/assessmentCriteria';
import { AssessmentLogRecord, MemberSession } from '../types/health';
import { ConfirmDialog } from './ConfirmDialog';
import { getRiskThemeClasses, ScoreGauge } from './RiskVisuals';

interface HistoryViewProps {
  member: MemberSession;
  logs: AssessmentLogRecord[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onDeleteLog: (logId: number) => Promise<void>;
  onStartAssessment: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  member,
  logs,
  isLoading,
  onRefresh,
  onDeleteLog,
  onStartAssessment,
}) => {
  const [riskFilter, setRiskFilter] = useState<number | 'all'>('all');
  const [selectedLog, setSelectedLog] = useState<AssessmentLogRecord | null>(
    null
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const personalLogs = useMemo(
    () => logs.filter((l) => l.member_id === member.member_id),
    [logs, member.member_id]
  );

  const filteredLogs = useMemo(() => {
    if (riskFilter === 'all') return personalLogs;
    return personalLogs.filter((l) => l.criteria_id === riskFilter);
  }, [personalLogs, riskFilter]);

  const stats = useMemo(() => {
    if (personalLogs.length === 0) {
      return { count: 0, avgTotal: 0, latestScore: 0, latestCriteria: null };
    }
    const sum = personalLogs.reduce((acc, l) => acc + l.total_score, 0);
    const latest = personalLogs[0];
    return {
      count: personalLogs.length,
      avgTotal: Number((sum / personalLogs.length).toFixed(1)),
      latestScore: latest.total_score,
      latestCriteria: getCriteriaById(latest.criteria_id),
    };
  }, [personalLogs]);

  // Chronological order for trend chart (oldest -> newest)
  const chartPoints = useMemo(
    () => [...personalLogs].slice(0, 12).reverse(),
    [personalLogs]
  );

  const handleConfirmDelete = async () => {
    if (pendingDeleteId === null) return;
    setIsDeleting(true);
    try {
      await onDeleteLog(pendingDeleteId);
      if (selectedLog?.log_id === pendingDeleteId) {
        setSelectedLog(null);
      }
      setPendingDeleteId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            ประวัติการประเมินรายบุคคล
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            สมาชิก: {member.full_name} · รหัสสมาชิก{' '}
            <span className="font-mono tabular-nums">#{member.member_id}</span>{' '}
            · ดึงข้อมูลจาก Google Sheets (ASSESSMENT_LOG)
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
            <span>รีเฟรชข้อมูล</span>
          </button>
          <button
            type="button"
            onClick={onStartAssessment}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>ทำแบบประเมินใหม่</span>
          </button>
        </div>
      </div>

      {/* Personal Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">จำนวนครั้งที่ประเมิน</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {stats.count}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              ครั้ง
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">คะแนนเฉลี่ยส่วนตัว</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {stats.avgTotal}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              / 18
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">คะแนนครั้งล่าสุด</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {stats.count > 0 ? stats.latestScore : '-'}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              / 18
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">สถานะล่าสุด</div>
          <div className="mt-1.5 text-sm font-semibold text-slate-900">
            {stats.latestCriteria ? (
              <span className={getRiskThemeClasses(stats.latestCriteria.color_key).text}>
                {stats.latestCriteria.emoji} {stats.latestCriteria.short_label}
              </span>
            ) : (
              <span className="text-slate-400">ยังไม่มีข้อมูล</span>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {!isLoading && personalLogs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <div className="text-4xl" aria-hidden="true">
            📋
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            คุณยังไม่มีประวัติการทำแบบประเมิน
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            เริ่มต้นประเมินสุขภาพระบบย่อยอาหาร 6 ข้อ เพื่อดูคะแนนความเสี่ยง
            คำแนะนำเฉพาะบุคคล และบันทึกประวัติลงใน Google Sheets
          </p>
          <button
            type="button"
            onClick={onStartAssessment}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800"
          >
            <ClipboardList className="h-4 w-4" />
            <span>ทำแบบประเมินครั้งแรก</span>
          </button>
        </div>
      ) : (
        <>
          {/* Trend Line Chart (when >= 1 record) */}
          {chartPoints.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    แนวโน้มคะแนนสุขภาพระบบย่อยอาหาร (สูงสุด 12 ครั้งล่าสุด)
                  </h3>
                  <p className="text-xs text-slate-500">
                    แกนตั้งแสดงคะแนนรวม 0–18 คะแนน (ยิ่งต่ำยิ่งดี)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span>0–4 ปกติ</span>
                  <span>·</span>
                  <span>5–9 เสี่ยงเล็กน้อย</span>
                  <span>·</span>
                  <span>10–14 เสี่ยงปานกลาง</span>
                  <span>·</span>
                  <span>15–18 เสี่ยงสูง</span>
                </div>
              </div>

              <div className="mt-4 w-full overflow-x-auto">
                <svg
                  viewBox="0 0 640 200"
                  className="h-48 w-full min-w-[420px]"
                  role="img"
                  aria-label="กราฟแนวโน้มคะแนนการประเมินรายบุคคล"
                >
                  {/* Threshold horizontal lines */}
                  {[0, 4, 9, 14, 18].map((tick) => {
                    const y = 170 - (tick / 18) * 145;
                    return (
                      <g key={tick}>
                        <line
                          x1="40"
                          y1={y}
                          x2="620"
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray={tick === 0 ? undefined : '4 4'}
                        />
                        <text
                          x="28"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 font-mono text-[10px]"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {/* Line connecting points */}
                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={chartPoints
                        .map((pt, idx) => {
                          const x =
                            chartPoints.length === 1
                              ? 330
                              : 56 + (idx / (chartPoints.length - 1)) * 548;
                          const y = 170 - (pt.total_score / 18) * 145;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {/* Points */}
                  {chartPoints.map((pt, idx) => {
                    const x =
                      chartPoints.length === 1
                        ? 330
                        : 56 + (idx / (chartPoints.length - 1)) * 548;
                    const y = 170 - (pt.total_score / 18) * 145;
                    const criteria = getCriteriaById(pt.criteria_id);
                    const theme = getRiskThemeClasses(criteria.color_key);

                    return (
                      <g
                        key={pt.log_id}
                        className="cursor-pointer"
                        onClick={() => setSelectedLog(pt)}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r="6"
                          fill="#FFFFFF"
                          stroke={theme.stroke}
                          strokeWidth="3"
                        />
                        <text
                          x={x}
                          y={y - 11}
                          textAnchor="middle"
                          className="fill-slate-800 font-mono text-[11px] font-semibold"
                        >
                          {pt.total_score}
                        </text>
                        <text
                          x={x}
                          y="190"
                          textAnchor="middle"
                          className="fill-slate-400 font-mono text-[10px]"
                        >
                          #{pt.log_id}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Filter Bar & Records Table */}
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-6">
              <h3 className="text-sm font-semibold text-slate-900">
                รายการประวัติทั้งหมด ({filteredLogs.length})
              </h3>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setRiskFilter('all')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    riskFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ทั้งหมด
                </button>
                {RESULT_CRITERIA_LIST.map((c) => (
                  <button
                    key={c.criteria_id}
                    type="button"
                    onClick={() => setRiskFilter(c.criteria_id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      riskFilter === c.criteria_id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c.emoji} {c.short_label}
                  </button>
                ))}
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                ไม่พบประวัติการประเมินในระดับความเสี่ยงที่เลือก
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs text-slate-500">
                        <th className="px-6 py-3 font-medium">รหัส</th>
                        <th className="px-4 py-3 font-medium">วัน-เวลาที่ประเมิน</th>
                        <th className="px-4 py-3 text-right font-medium">
                          ส่วนบน (Q1–3)
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          ส่วนล่าง (Q4–6)
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          คะแนนรวม
                        </th>
                        <th className="px-4 py-3 font-medium">ผลประเมิน</th>
                        <th className="px-6 py-3 text-right font-medium">
                          จัดการ
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLogs.map((log) => {
                        const criteria = getCriteriaById(log.criteria_id);
                        const theme = getRiskThemeClasses(criteria.color_key);

                        return (
                          <tr
                            key={log.log_id}
                            className="transition-colors hover:bg-slate-50/70"
                          >
                            <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-slate-500">
                              #{log.log_id}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-700">
                              {formatThaiDateTime(log.assessed_at)}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700">
                              {log.upper_gi_score} / 9
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700">
                              {log.lower_gi_score} / 9
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                              {log.total_score} / 18
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`text-xs font-medium ${theme.text}`}
                              >
                                {criteria.emoji} {criteria.short_label}
                              </span>
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedLog(log)}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>ดูผล</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(log.log_id)}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                                  aria-label={`ลบประวัติ #${log.log_id}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card List */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {filteredLogs.map((log) => {
                    const criteria = getCriteriaById(log.criteria_id);
                    const theme = getRiskThemeClasses(criteria.color_key);

                    return (
                      <div key={log.log_id} className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs text-slate-500">
                              <span className="font-mono tabular-nums">
                                #{log.log_id}
                              </span>{' '}
                              · {formatThaiDateTime(log.assessed_at)}
                            </div>
                            <div
                              className={`mt-1 text-sm font-semibold ${theme.text}`}
                            >
                              {criteria.emoji} {criteria.risk_status}
                            </div>
                          </div>
                          <div className="font-mono text-lg font-bold tabular-nums text-slate-900">
                            {log.total_score}/18
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-mono tabular-nums">
                            ส่วนบน {log.upper_gi_score}/9 · ส่วนล่าง{' '}
                            {log.lower_gi_score}/9
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedLog(log)}
                              className="rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-700"
                            >
                              รายละเอียด
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(log.log_id)}
                              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-rose-600"
                              aria-label={`ลบประวัติ #${log.log_id}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            {(() => {
              const criteria = getCriteriaById(selectedLog.criteria_id);
              const theme = getRiskThemeClasses(criteria.color_key);
              const answers = parseQ1ToQ6Detail(selectedLog.q1_to_q6_detail);

              return (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="text-xs text-slate-500">
                        บันทึกผลรหัส{' '}
                        <span className="font-mono tabular-nums">
                          #{selectedLog.log_id}
                        </span>{' '}
                        · {formatThaiDateTime(selectedLog.assessed_at)}
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">
                        รายละเอียดผลการประเมินสุขภาพระบบย่อยอาหาร
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLog(null)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label="ปิดหน้าต่าง"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-12">
                    <div className="flex justify-center sm:col-span-5">
                      <ScoreGauge
                        score={selectedLog.total_score}
                        maxScore={18}
                        colorKey={criteria.color_key}
                        emoji={criteria.emoji}
                      />
                    </div>
                    <div className="space-y-3 sm:col-span-7">
                      <div
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold ${theme.bgSoft} ${theme.border} ${theme.text}`}
                      >
                        <span>{criteria.emoji}</span>
                        <span>{criteria.risk_status}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600">
                        {criteria.summary}
                      </p>
                      <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                        <div className="rounded-lg bg-slate-50 p-3">
                          <div className="text-slate-500">
                            ทางเดินอาหารส่วนบน
                          </div>
                          <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                            {selectedLog.upper_gi_score} / 9
                          </div>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-3">
                          <div className="text-slate-500">
                            ทางเดินอาหารส่วนล่าง
                          </div>
                          <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                            {selectedLog.lower_gi_score} / 9
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h4 className="text-sm font-semibold text-slate-900">
                      คะแนนคำตอบรายข้อ (Q1–Q6)
                    </h4>
                    <div className="mt-3 divide-y divide-slate-100">
                      {ASSESSMENT_QUESTIONS.map((q, idx) => {
                        const score = answers[idx] ?? 0;
                        const opt = SCORE_OPTIONS.find(
                          (o) => o.score === score
                        );
                        return (
                          <div
                            key={q.question_id}
                            className="flex items-center justify-between gap-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-medium text-slate-800">
                                {q.question_id}. {q.title}
                              </span>
                              <span className="ml-2 text-slate-500">
                                ({opt?.label})
                              </span>
                            </div>
                            <span className="font-mono font-semibold tabular-nums text-slate-900">
                              {score} / 3
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-5">
                    <h4 className="text-sm font-semibold text-slate-900">
                      คำแนะนำสุขภาพประจำระดับคะแนน
                    </h4>
                    <ul className="mt-2.5 space-y-2">
                      {criteria.recommendations.map((r, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600"
                        >
                          <span className="font-mono font-semibold text-teal-700">
                            {i + 1}.
                          </span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingDeleteId !== null}
        variant="danger"
        title="ลบประวัติการประเมินออกจาก Google Sheets?"
        description={`คุณต้องการลบรายการประเมินรหัส #${pendingDeleteId} ออกจากตาราง ASSESSMENT_LOG ใน Google Sheets หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`}
        confirmLabel="ยืนยันการลบ"
        cancelLabel="ยกเลิก"
        loading={isDeleting}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
