import React from 'react';
import { RiskColorKey } from '../types/health';

export function getRiskThemeClasses(colorKey: RiskColorKey) {
  switch (colorKey) {
    case 'green':
      return {
        text: 'text-emerald-700',
        bgSoft: 'bg-emerald-50',
        border: 'border-emerald-200',
        bar: 'bg-emerald-600',
        stroke: '#16A34A',
      };
    case 'yellow':
      return {
        text: 'text-amber-700',
        bgSoft: 'bg-amber-50',
        border: 'border-amber-200',
        bar: 'bg-amber-500',
        stroke: '#CA8A04',
      };
    case 'orange':
      return {
        text: 'text-orange-700',
        bgSoft: 'bg-orange-50',
        border: 'border-orange-200',
        bar: 'bg-orange-500',
        stroke: '#EA580C',
      };
    case 'red':
      return {
        text: 'text-rose-700',
        bgSoft: 'bg-rose-50',
        border: 'border-rose-200',
        bar: 'bg-rose-600',
        stroke: '#DC2626',
      };
  }
}

interface ScoreGaugeProps {
  score: number;
  maxScore?: number;
  colorKey: RiskColorKey;
  emoji: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  maxScore = 18,
  colorKey,
  emoji,
}) => {
  const clamped = Math.max(0, Math.min(maxScore, score));
  const ratio = clamped / maxScore;
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);
  const theme = getRiskThemeClasses(colorKey);

  // Needle angle from -180deg (left) to 0deg (right)
  const angleRad = Math.PI * (1 - ratio);
  const needleX = 110 + (radius - 14) * Math.cos(angleRad);
  const needleY = 105 - (radius - 14) * Math.sin(angleRad);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-56">
        <svg
          viewBox="0 0 220 128"
          className="w-full overflow-visible"
          aria-label={`คะแนนความเสี่ยง ${clamped} จาก ${maxScore}`}
        >
          {/* Background segmented reference arcs */}
          <path
            d="M 26 105 A 84 84 0 0 1 194 105"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="16"
            strokeLinecap="round"
          />
          {/* Active score arc */}
          <path
            d="M 26 105 A 84 84 0 0 1 194 105"
            fill="none"
            stroke={theme.stroke}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
          {/* Needle indicator */}
          <line
            x1="110"
            y1="105"
            x2={needleX}
            y2={needleY}
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="110" cy="105" r="6" fill="#0F172A" />

          {/* Scale bounds */}
          <text
            x="22"
            y="124"
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[11px]"
          >
            0
          </text>
          <text
            x="110"
            y="12"
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[11px]"
          >
            9
          </text>
          <text
            x="198"
            y="124"
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[11px]"
          >
            18
          </text>
        </svg>

        <div className="mt-1 text-center">
          <div className="text-4xl leading-none" aria-hidden="true">
            {emoji}
          </div>
          <div className="mt-2 flex items-baseline justify-center gap-1 font-mono tabular-nums">
            <span className="text-3xl font-bold text-slate-900">{clamped}</span>
            <span className="text-sm text-slate-400">/ {maxScore} คะแนน</span>
          </div>
        </div>
      </div>

      {/* 4-Level Color Legend Strip */}
      <div className="mt-4 grid w-full max-w-xs grid-cols-4 gap-1.5 text-center text-[11px] font-medium">
        <div className="rounded bg-emerald-50 py-1 text-emerald-700">
          0–4 ปกติ
        </div>
        <div className="rounded bg-amber-50 py-1 text-amber-700">
          5–9 เล็กน้อย
        </div>
        <div className="rounded bg-orange-50 py-1 text-orange-700">
          10–14 กลาง
        </div>
        <div className="rounded bg-rose-50 py-1 text-rose-700">
          15–18 สูง
        </div>
      </div>
    </div>
  );
};
