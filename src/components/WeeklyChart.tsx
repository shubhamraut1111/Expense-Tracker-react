import { useMemo, useState } from "react";
import { formatMoney } from "../data";
import type { Transaction } from "../types";

interface Day {
  label: string;
  full: string;
  value: number;
  isToday: boolean;
}

export default function WeeklyChart({ transactions }: { transactions: Transaction[] }) {
  const [hovered, setHovered] = useState<number | null>(null);

  const days: Day[] = useMemo(() => {
    const arr: Day[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const value = transactions
        .filter((t) => t.type === "expense" && t.date === iso)
        .reduce((s, t) => s + t.amount, 0);
      arr.push({
        label: d.toLocaleDateString("en-US", { weekday: "narrow" }),
        full: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
        value,
        isToday: i === 0,
      });
    }
    return arr;
  }, [transactions]);

  const max = Math.max(...days.map((d) => d.value), 1);
  const totalWeek = days.reduce((s, d) => s + d.value, 0);
  const avg = totalWeek / 7;

  return (
    <div>
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Last 7 days</p>
          <p className="font-display text-2xl font-bold text-slate-900 tnum mt-1">
            {formatMoney(totalWeek)}
            <span className="text-sm font-medium text-slate-400 ml-2">total</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Daily average</p>
          <p className="text-sm font-semibold text-slate-700 tnum">{formatMoney(avg)}</p>
        </div>
      </div>

      <div className="relative">
        {/* tooltip */}
        {hovered !== null && days[hovered] && (
          <div
            className="absolute -top-2 z-10 -translate-y-full pointer-events-none animate-fadeIn"
            style={{ left: `${(hovered / 6) * 100}%`, transform: `translate(-50%, -100%)` }}
          >
            <div className="bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-lg whitespace-nowrap">
              {days[hovered].full} · <span className="tnum font-bold">{formatMoney(days[hovered].value)}</span>
            </div>
          </div>
        )}

        <div className="flex items-end gap-2 sm:gap-3 h-36 pt-8">
          {days.map((d, i) => {
            const h = d.value === 0 ? 4 : Math.max((d.value / max) * 100, 6);
            const isHovered = hovered === i;
            return (
              <div
                key={i}
                className="flex-1 flex flex-col items-center gap-2 h-full justify-end cursor-pointer group"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <span className={`text-[11px] font-semibold tnum transition-opacity ${isHovered && d.value > 0 ? "opacity-100" : "opacity-0"}`}>
                  {formatMoney(d.value)}
                </span>
                <div
                  className={`w-full max-w-[44px] rounded-t-xl rounded-b-md transition-all duration-500 animate-growBar ${
                    d.isToday
                      ? "bg-gradient-to-t from-lime-500 to-lime-400 shadow-lg shadow-lime-200"
                      : isHovered
                        ? "bg-slate-900"
                        : "bg-slate-200 group-hover:bg-slate-300"
                  }`}
                  style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
                />
                <span className={`text-[11px] font-semibold ${d.isToday ? "text-lime-600" : "text-slate-400"}`}>
                  {d.isToday ? "Today" : d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* baseline */}
      <div className="h-px bg-slate-100 mt-1" />
    </div>
  );
}
