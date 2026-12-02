import React, { useState } from 'react';
import {
  Database,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import {
  AssessmentLogRecord,
  MemberRecord,
  SpreadsheetConnection,
} from '../types/health';
import { ConfirmDialog } from './ConfirmDialog';

interface DatabaseInfoViewProps {
  connection: SpreadsheetConnection;
  googleEmail: string | null;
  members: MemberRecord[];
  logs: AssessmentLogRecord[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onDisconnectSpreadsheet: () => void;
}

export const DatabaseInfoView: React.FC<DatabaseInfoViewProps> = ({
  connection,
  googleEmail,
  members,
  logs,
  isLoading,
  onRefresh,
  onDisconnectSpreadsheet,
}) => {
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            ข้อมูลการเชื่อมต่อฐานข้อมูล Google Sheets
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            โครงสร้างฐานข้อมูลเชิงสัมพันธ์ (Relational Schema) ตามเอกสารออกแบบระบบของนักศึกษา
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            />
            <span>ซิงค์ข้อมูล</span>
          </button>

          <a
            href={connection.spreadsheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>เปิดดูใน Google Sheets</span>
          </a>
        </div>
      </div>

      {/* Connected File Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-slate-500">ชื่อสเปรดชีตที่เชื่อมต่อ</div>
              <div className="truncate text-base font-semibold text-slate-900">
                {connection.title}
              </div>
              <div className="mt-1 break-all font-mono text-xs text-slate-500">
                ID: {connection.spreadsheetId}
              </div>
              {googleEmail && (
                <div className="mt-1 text-xs text-slate-500">
                  บัญชีผู้เชื่อมต่อ: {googleEmail}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-mono text-xs font-semibold text-slate-700">
                member
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                {members.length}
              </div>
              <div className="text-[11px] text-slate-500">สมาชิก</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-mono text-xs font-semibold text-slate-700">
                ASSESSMENT_LOG
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                {logs.length}
              </div>
              <div className="text-[11px] text-slate-500">ประวัติประเมิน</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-mono text-xs font-semibold text-slate-700">
                QUESTIONS
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                6
              </div>
              <div className="text-[11px] text-slate-500">ข้อคำถาม</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-mono text-xs font-semibold text-slate-700">
                RESULT_CRITERIA
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                4
              </div>
              <div className="text-[11px] text-slate-500">เกณฑ์แปรผล</div>
            </div>
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setConfirmDisconnect(true)}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <Unlink className="h-3.5 w-3.5" />
              <span>สลับไฟล์ Google Sheets</span>
            </button>
          </div>
        </div>

        {/* Relational Schema & Academic Reference */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Database className="h-4 w-4 text-teal-700" />
            <span>ความสัมพันธ์ของฐานข้อมูล (Relational Schema)</span>
          </div>

          <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold text-slate-800">
                1. MEMBER → ASSESSMENT_LOG (1:N)
              </div>
              <p className="mt-1">
                เชื่อมด้วย <span className="font-mono">member_id</span> สมาชิก 1 คน
                สามารถทำแบบประเมินและบันทึกประวัติได้หลายครั้ง
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="font-semibold text-slate-800">
                2. RESULT_CRITERIA → ASSESSMENT_LOG (1:N)
              </div>
              <p className="mt-1">
                เชื่อมด้วย <span className="font-mono">criteria_id</span>{' '}
                เพื่อจับคู่คะแนนรวมกับระดับความเสี่ยงและคำแนะนำสุขภาพ
              </p>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <span className="font-medium text-slate-700">แหล่งอ้างอิงโครงสร้างแบบประเมิน: </span>
              <a
                href="https://hed.hss.moph.go.th/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 underline hover:text-teal-800"
              >
                กองสุขศึกษา กรมสนับสนุนบริการสุขภาพ (ST-5 / THI-15)
              </a>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDisconnect}
        title="สลับไฟล์ฐานข้อมูล Google Sheets?"
        description="คุณต้องการยกเลิกการเชื่อมต่อกับสเปรดชีตปัจจุบันในหน้านี้เพื่อเลือกหรือสร้างสเปรดชีตใหม่หรือไม่? (ข้อมูลเดิมใน Google Sheets ของคุณจะไม่ถูกลบ)"
        confirmLabel="สลับสเปรดชีต"
        cancelLabel="ยกเลิก"
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={() => {
          setConfirmDisconnect(false);
          onDisconnectSpreadsheet();
        }}
      />
    </div>
  );
};
