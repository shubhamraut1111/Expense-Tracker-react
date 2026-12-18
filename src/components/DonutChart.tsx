import { useMemo, useState } from "react";
import { CATEGORIES, formatMoney } from "../data";

interface Slice {
  id: string;
  label: string;
  color: string;
  value: number;
  pct: number;
}

export default function DonutChart({ data, total }: { data: { id: string; value: number }[]; total: number }) {
  const [hovered, setHovered] = useState<string | null>(null);

  const slices: Slice[] = useMemo(() => {
    if (total <= 0) return [];
    return data
      .filter((d) => d.value > 0)
      .map((d) => {
        const cat = CATEGORIES.find((c) => c.id === d.id);
        return {
          id: d.id,
          label: cat?.label ?? d.id,
          color: cat?.color ?? "#94a3b8",
          value: d.value,
          pct: (d.value / total) * 100,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [data, total]);

  const R = 72;
  const C = 2 * Math.PI * R;
  let offset = 0;

  const hoveredSlice = slices.find((s) => s.id === hovered);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      {/* Donut */}
      <div className="relative shrink-0" onMouseLeave={() => setHovered(null)}>
        <svg width="180" height="180" viewBox="0 0 180 180" className="-rotate-90">
          <circle cx="90" cy="90" r={R} fill="none" stroke="#F1F5F9" strokeWidth="22" />
          {slices.map((s) => {
            const len = (s.pct / 100) * C;
            const dash = `${Math.max(len - 3, 0)} ${C - Math.max(len - 3, 0)}`;
            const off = -offset;
            offset += len;
            const isHovered = hovered === s.id;
            const dimmed = hovered && !isHovered;
            return (
              <circle
                key={s.id}
                cx="90" cy="90" r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={isHovered ? 26 : 22}
                strokeDasharray={dash}
                strokeDashoffset={off}
                strokeLinecap="round"
                className="donut-seg cursor-pointer"
                style={{ opacity: dimmed ? 0.25 : 1 }}
                onMouseEnter={() => setHovered(s.id)}
              />
            );
          })}
          {total <= 0 && (
            <circle cx="90" cy="90" r={R} fill="none" stroke="#E2E8F0" strokeWidth="22" strokeDasharray="4 8" />
          )}
        </svg>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
          {hoveredSlice ? (
            <>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">{hoveredSlice.label}</span>
              <span className="font-display text-2xl font-bold text-slate-900 tnum mt-0.5">{formatMoney(hoveredSlice.value)}</span>
              <span className="text-xs font-medium text-slate-500 tnum">{hoveredSlice.pct.toFixed(1)}%</span>
            </>
          ) : (
            <>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Total spent</span>
              <span className="font-display text-[26px] leading-tight font-bold text-slate-900 tnum mt-0.5">{formatMoney(total)}</span>
              <span className="text-xs text-slate-500">{slices.length} categories</span>
            </>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 w-full space-y-1">
        {slices.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-6">No expenses yet.<br />Add one to see the breakdown.</p>
        )}
        {slices.slice(0, 6).map((s) => (
          <button
            key={s.id}
            onMouseEnter={() => setHovered(s.id)}
            onMouseLeave={() => setHovered(null)}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-all duration-200 ${hovered === s.id ? "bg-slate-50 scale-[1.01]" : "hover:bg-slate-50"}`}
          >
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
            <span className="flex-1 text-sm font-medium text-slate-700 truncate">{s.label}</span>
            <span className="text-sm font-semibold text-slate-900 tnum">{formatMoney(s.value)}</span>
            <span className="text-xs text-slate-400 tnum w-10 text-right">{s.pct.toFixed(0)}%</span>
          </button>
        ))}
        {slices.length > 6 && (
          <p className="text-xs text-slate-400 px-3 pt-1">+ {slices.length - 6} more categories</p>
        )}
      </div>
    </div>
  );
}
