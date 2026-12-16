import React from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
  helper?: string;
}

export const HorizontalBarChart: React.FC<{
  title: string;
  data: ChartDatum[];
  suffix?: string;
  thresholdWarn?: number;
}> = ({ title, data, suffix = '%', thresholdWarn }) => {
  const maxVal = Math.max(100, ...data.map((d) => d.value));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <h3 className="text-sm font-bold text-[#0F172A] mb-4">{title}</h3>
      {data.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">No data available yet.</p>
      ) : (
        <div className="space-y-3.5">
          {data.map((item) => {
            const pct = Math.min(100, Math.round((item.value / maxVal) * 100));
            const isWarn = thresholdWarn !== undefined && item.value < thresholdWarn;
            const barColor = isWarn ? '#DC2626' : item.color || '#2563EB';
            return (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700 truncate pr-2">{item.label}</span>
                  <span className={`font-bold ${isWarn ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
                    {item.value}
                    {suffix}
                    {item.helper ? ` (${item.helper})` : ''}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const VerticalBarChart: React.FC<{
  title: string;
  data: ChartDatum[];
  suffix?: string;
}> = ({ title, data, suffix = '' }) => {
  const maxVal = Math.max(10, ...data.map((d) => d.value));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <h3 className="text-sm font-bold text-[#0F172A] mb-4">{title}</h3>
      {data.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">No chart data available.</p>
      ) : (
        <div className="flex items-end justify-between gap-3 h-48 pt-4">
          {data.map((d, i) => {
            const heightPct = Math.max(8, Math.round((d.value / maxVal) * 100));
            const color = d.color || (i % 2 === 0 ? '#2563EB' : '#4F46E5');
            return (
              <div key={d.label} className="flex-1 flex flex-col items-center h-full justify-end">
                <span className="text-[11px] font-bold text-slate-700 mb-1">
                  {d.value}
                  {suffix}
                </span>
                <div className="w-full max-w-[44px] bg-slate-100 rounded-t-lg h-full flex items-end overflow-hidden">
                  <div
                    className="w-full rounded-t-lg transition-all duration-500"
                    style={{ height: `${heightPct}%`, backgroundColor: color }}
                  />
                </div>
                <span className="mt-2 text-[11px] font-medium text-slate-500 truncate max-w-full">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const DonutGauge: React.FC<{
  percentage: number;
  label: string;
  sublabel?: string;
  color?: string;
}> = ({ percentage, label, sublabel, color }) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeColor = color || (clamped < 75 ? '#DC2626' : '#16A34A');
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={radius} stroke="#E2E8F0" strokeWidth="10" fill="none" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            fill="none"
          />
        </svg>
        <span className="absolute text-lg font-extrabold text-[#0F172A]">{clamped}%</span>
      </div>
      <div>
        <p className="text-sm font-bold text-[#0F172A]">{label}</p>
        {sublabel && <p className="text-xs text-slate-500 mt-1">{sublabel}</p>}
      </div>
    </div>
  );
};
