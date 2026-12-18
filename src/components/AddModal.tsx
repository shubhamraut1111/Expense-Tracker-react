import { useEffect, useMemo, useState } from "react";
import { X, Check, TrendingDown, TrendingUp } from "lucide-react";
import { CATEGORIES, PAYMENTS } from "../data";
import { getCategoryIcon } from "./CategoryIcon";
import type { Transaction, TxType } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  editing?: Transaction | null;
}

export default function AddModal({ open, onClose, onSave, editing }: Props) {
  const [type, setType] = useState<TxType>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("food");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [payment, setPayment] = useState("Card");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      if (editing) {
        setType(editing.type);
        setTitle(editing.title);
        setAmount(String(editing.amount));
        setCategory(editing.category);
        setDate(editing.date);
        setPayment(editing.payment);
        setNote(editing.note ?? "");
      } else {
        setType("expense");
        setTitle("");
        setAmount("");
        setCategory("food");
        setDate(new Date().toISOString().slice(0, 10));
        setPayment("Card");
        setNote("");
      }
      setError("");
    }
  }, [open, editing]);

  useEffect(() => {
    if (type === "income" && category !== "income") setCategory("income");
    if (type === "expense" && category === "income") setCategory("food");
  }, [type]); // eslint-disable-line

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const availableCats = useMemo(
    () => CATEGORIES.filter((c) => (type === "income" ? c.id === "income" : c.id !== "income")),
    [type]
  );

  const parsed = parseFloat(amount);
  const valid = title.trim().length > 0 && !isNaN(parsed) && parsed > 0;

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError(!title.trim() ? "Please add a title for this entry." : "Please enter a valid amount greater than 0.");
      return;
    }
    onSave({
      id: editing?.id ?? Math.random().toString(36).slice(2, 10),
      title: title.trim(),
      amount: Math.round(parsed * 100) / 100,
      category,
      type,
      date,
      payment,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm animate-fadeIn" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[92vh] overflow-y-auto animate-scaleIn"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white/90 backdrop-blur z-10 flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">{editing ? "Edit entry" : "Add new entry"}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Track it in seconds — it updates everything instantly.</p>
          </div>
          <button type="button" onClick={onClose} className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${type === "expense" ? "bg-white shadow text-slate-900" : "text-slate-500 hover:text-slate-700"}`}
            >
              <TrendingDown className="h-4 w-4 text-rose-500" /> Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${type === "income" ? "bg-white shadow text-slate-900" : "text-slate-500 hover:text-slate-700"}`}
            >
              <TrendingUp className="h-4 w-4 text-emerald-500" /> Income
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Title</label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === "income" ? "e.g. Salary, Freelance work" : "e.g. Groceries, Coffee, Rent"}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100 transition-all"
            />
          </div>

          {/* Amount */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Amount</label>
            <div className="mt-1.5 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-bold text-slate-400">$</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-3 font-display text-xl font-bold tnum placeholder:text-slate-300 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100 transition-all"
              />
            </div>
            {/* quick amounts */}
            <div className="flex gap-2 mt-2">
              {[10, 25, 50, 100].map((v) => (
                <button key={v} type="button" onClick={() => setAmount(String(v))} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 hover:bg-lime-100 hover:text-lime-700 text-slate-600 transition-colors tnum">
                  ${v}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Category</label>
            <div className={`grid gap-2 mt-2 ${type === "income" ? "grid-cols-1 max-w-xs mx-auto w-full" : "grid-cols-4"}`}>
              {availableCats.map((c) => {
                const Icon = getCategoryIcon(c.icon);
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`flex flex-col items-center gap-1.5 py-3 rounded-2xl border transition-all duration-200 ${active ? "border-transparent shadow-md scale-[1.02]" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`}
                    style={active ? { background: c.bg, boxShadow: `0 4px 20px ${c.color}33` } : undefined}
                  >
                    <span className="h-9 w-9 rounded-xl flex items-center justify-center" style={{ background: active ? c.color : c.bg, color: active ? "#fff" : c.color }}>
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[10px] font-semibold leading-tight text-center px-1" style={{ color: active ? "#0f172a" : "#64748b" }}>
                      {c.label.split(" ")[0]}
                    </span>
                    {active && <Check className="h-3 w-3 text-slate-700" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date + Payment */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100 transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Payment</label>
              <select
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100 transition-all appearance-none"
              >
                {PAYMENTS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Note <span className="normal-case font-normal text-slate-300">(optional)</span></label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a little context…"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-100 transition-all"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-sm font-medium px-4 py-3 animate-slideDown">{error}</div>
          )}

          <button
            type="submit"
            className={`w-full py-3.5 rounded-2xl font-display font-bold text-[15px] text-white transition-all active:scale-[0.98] ${type === "income" ? "bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-200" : "bg-slate-900 hover:bg-slate-800 shadow-lg shadow-slate-300"}`}
          >
            {editing ? "Save changes" : type === "income" ? "Add income" : "Add expense"}
          </button>
        </div>
      </form>
    </div>
  );
}
