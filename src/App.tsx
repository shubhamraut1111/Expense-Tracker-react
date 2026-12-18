import { useEffect, useMemo, useRef, useState } from "react";
import {
  Wallet, Plus, Search, Download, Trash2, Pencil, ArrowDownLeft, ArrowUpRight,
  PiggyBank, X, RotateCcw, Sparkles, AlertTriangle, CheckCircle2, ReceiptText,
  ChevronDown, Flame, Target, Undo2,
} from "lucide-react";
import { CATEGORIES, MONTHLY_BUDGET, formatMoney, formatMoneyFull, formatDate, seedTransactions } from "./data";
import { getCategoryIcon } from "./components/CategoryIcon";
import DonutChart from "./components/DonutChart";
import WeeklyChart from "./components/WeeklyChart";
import AddModal from "./components/AddModal";
import type { Transaction, TxType } from "./types";

const STORAGE_KEY = "mintly-transactions-v1";

function loadTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch { /* ignore */ }
  return seedTransactions();
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function App() {
  const [txs, setTxs] = useState<Transaction[]>(loadTransactions);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TxType>("all");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [period, setPeriod] = useState<"all" | "today" | "week" | "month">("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string; undo?: () => void } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(txs)); } catch { /* ignore */ }
  }, [txs]);

  const showToast = (msg: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), msg, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  };

  // ---- derived stats ----
  const incomeTotal = useMemo(() => txs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0), [txs]);
  const expenseTotal = useMemo(() => txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0), [txs]);
  const balance = incomeTotal - expenseTotal;
  const savingsRate = incomeTotal > 0 ? Math.max(0, ((incomeTotal - expenseTotal) / incomeTotal) * 100) : 0;
  const budgetPct = Math.min(100, (expenseTotal / MONTHLY_BUDGET) * 100);
  const budgetLeft = MONTHLY_BUDGET - expenseTotal;

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    txs.filter((t) => t.type === "expense").forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount));
    return Array.from(map.entries()).map(([id, value]) => ({ id, value }));
  }, [txs]);

  const topCategory = useMemo(() => {
    if (!categoryTotals.length) return null;
    const top = [...categoryTotals].sort((a, b) => b.value - a.value)[0];
    const cat = CATEGORIES.find((c) => c.id === top.id);
    return { ...top, cat, pct: expenseTotal ? (top.value / expenseTotal) * 100 : 0 };
  }, [categoryTotals, expenseTotal]);

  const todaySpent = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return txs.filter((t) => t.type === "expense" && t.date === today).reduce((s, t) => s + t.amount, 0);
  }, [txs]);

  const txCountToday = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return txs.filter((t) => t.date === today).length;
  }, [txs]);

  // ---- filtered list ----
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
    const monthAgo = new Date(now); monthAgo.setDate(now.getDate() - 30);

    let list = txs.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (catFilter !== "all" && t.category !== catFilter) return false;
      if (period === "today" && t.date !== todayIso) return false;
      if (period === "week" && new Date(t.date) < weekAgo) return false;
      if (period === "month" && new Date(t.date) < monthAgo) return false;
      if (q) {
        const catLabel = CATEGORIES.find((c) => c.id === t.category)?.label ?? "";
        const hay = `${t.title} ${t.note ?? ""} ${catLabel} ${t.payment}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === "newest") return b.date.localeCompare(a.date) || b.amount - a.amount;
      if (sort === "oldest") return a.date.localeCompare(b.date);
      if (sort === "highest") return b.amount - a.amount;
      return a.amount - b.amount;
    });
    return list;
  }, [txs, search, typeFilter, catFilter, period, sort]);

  const hasFilters = search || typeFilter !== "all" || catFilter !== "all" || period !== "all";

  const clearFilters = () => { setSearch(""); setTypeFilter("all"); setCatFilter("all"); setPeriod("all"); };

  // ---- actions ----
  const handleSave = (tx: Transaction) => {
    if (editing) {
      setTxs((prev) => prev.map((t) => (t.id === tx.id ? tx : t)));
      showToast("Entry updated successfully");
    } else {
      setTxs((prev) => [tx, ...prev]);
      showToast(tx.type === "income" ? "Income added" : "Expense added");
    }
    setModalOpen(false);
    setEditing(null);
  };

  const handleDelete = (tx: Transaction) => {
    setTxs((prev) => prev.filter((t) => t.id !== tx.id));
    showToast(`Deleted "${tx.title}"`, () => setTxs((prev) => [tx, ...prev]));
  };

  const handleEdit = (tx: Transaction) => { setEditing(tx); setModalOpen(true); };

  const openAdd = () => { setEditing(null); setModalOpen(true); };

  const exportCSV = () => {
    const rows = [["Title", "Type", "Category", "Amount", "Date", "Payment", "Note"], ...filtered.map((t) => [
      t.title, t.type, CATEGORIES.find((c) => c.id === t.category)?.label ?? t.category,
      String(t.amount), t.date, t.payment, t.note ?? "",
    ])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "mintly-expenses.csv"; a.click();
    URL.revokeObjectURL(url);
    showToast("Exported as CSV");
  };

  const resetDemo = () => {
    setTxs(seedTransactions());
    showToast("Demo data restored");
  };

  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="min-h-screen relative">
      {/* ambient background blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="absolute top-1/2 -left-40 h-80 w-80 rounded-full bg-violet-300/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/3 h-64 w-64 rounded-full bg-orange-200/20 blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* ===== Header ===== */}
        <header className="flex items-center justify-between gap-4 py-5 animate-fadeUp">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg shadow-slate-300 rotate-3">
              <Wallet className="h-5 w-5 text-lime-400" />
            </div>
            <div>
              <p className="font-display text-xl font-bold leading-none tracking-tight text-slate-900">Mintly<span className="text-lime-500">.</span></p>
              <p className="text-[11px] font-medium text-slate-400 mt-0.5">Expense Tracker</p>
            </div>
          </div>

          <div className="hidden md:flex flex-1 max-w-sm mx-4 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expenses, categories…"
              className="w-full rounded-full border border-slate-200 bg-white/80 backdrop-blur pl-10 pr-4 py-2.5 text-sm placeholder:text-slate-400 focus:border-lime-500 focus:ring-4 focus:ring-lime-100 transition-all shadow-sm"
            />
          </div>

          <div className="flex items-center gap-3">
            <button onClick={resetDemo} title="Reset demo data" className="hidden sm:flex h-10 w-10 rounded-full border border-slate-200 bg-white items-center justify-center text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-all">
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={openAdd}
              className="flex items-center gap-2 rounded-full bg-slate-900 text-white pl-4 pr-5 py-2.5 text-sm font-semibold shadow-lg shadow-slate-300 hover:bg-slate-800 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              <Plus className="h-4 w-4 text-lime-400" strokeWidth={3} />
              <span className="hidden sm:inline">Add expense</span>
              <span className="sm:hidden">Add</span>
            </button>
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-lime-400 to-emerald-500 flex items-center justify-center text-white font-display font-bold text-sm shadow-md shadow-lime-200 ring-2 ring-white">
              A
            </div>
          </div>
        </header>

        {/* mobile search */}
        <div className="md:hidden relative mb-4 animate-fadeUp" style={{ animationDelay: "40ms" }}>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expenses…"
            className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm placeholder:text-slate-400 focus:border-lime-500 focus:ring-4 focus:ring-lime-100 transition-all shadow-sm"
          />
        </div>

        {/* ===== Greeting ===== */}
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6 animate-fadeUp" style={{ animationDelay: "80ms" }}>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {greeting()}, <span className="font-serif italic font-normal text-slate-500">Alex</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">{todayLabel} · {txCountToday} {txCountToday === 1 ? "entry" : "entries"} today · {formatMoney(todaySpent)} spent today</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold bg-white border border-slate-200 rounded-full px-3.5 py-2 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-lime-500 animate-pulse" />
            {txs.length} total entries
          </div>
        </div>

        {/* ===== Main grid ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* ---- Left column ---- */}
          <div className="lg:col-span-8 space-y-5">
            {/* Hero balance card */}
            <section className="relative overflow-hidden rounded-[28px] bg-slate-950 text-white p-6 sm:p-8 shadow-2xl shadow-slate-300 grain animate-fadeUp" style={{ animationDelay: "120ms" }}>
              <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-lime-400/20 blur-3xl" />
              <div className="absolute -bottom-32 -left-16 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="absolute top-6 right-6 hidden sm:flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-white/40">
                <Sparkles className="h-3.5 w-3.5 text-lime-400" /> Net balance
              </div>

              <div className="relative">
                <p className="text-sm font-medium text-white/50">Total balance</p>
                <p className="font-display text-5xl sm:text-6xl font-bold tracking-tight tnum mt-2">
                  {formatMoneyFull(balance)}
                </p>
                <p className="text-sm text-white/40 mt-2">
                  {balance >= 0 ? "You're in the green — keep it up." : "Spending exceeds income this period."}
                </p>

                <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-8">
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-bold uppercase tracking-widest">
                      <ArrowDownLeft className="h-3.5 w-3.5" /> Income
                    </div>
                    <p className="font-display text-lg sm:text-xl font-bold tnum mt-1.5">{formatMoney(incomeTotal)}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-rose-400 text-[11px] font-bold uppercase tracking-widest">
                      <ArrowUpRight className="h-3.5 w-3.5" /> Expenses
                    </div>
                    <p className="font-display text-lg sm:text-xl font-bold tnum mt-1.5">{formatMoney(expenseTotal)}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-lime-400 text-[11px] font-bold uppercase tracking-widest">
                      <PiggyBank className="h-3.5 w-3.5" /> Savings
                    </div>
                    <p className="font-display text-lg sm:text-xl font-bold tnum mt-1.5">{savingsRate.toFixed(0)}%</p>
                  </div>
                </div>

                {/* Budget progress */}
                <div className="mt-7">
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-semibold text-white/60 flex items-center gap-1.5"><Target className="h-3.5 w-3.5 text-lime-400" /> Monthly budget</span>
                    <span className="tnum text-white/60">{formatMoney(expenseTotal)} of {formatMoney(MONTHLY_BUDGET)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full progress-fill ${budgetPct >= 100 ? "bg-rose-400" : budgetPct >= 75 ? "bg-amber-400" : "bg-gradient-to-r from-lime-500 to-lime-300"}`}
                      style={{ width: `${budgetPct}%` }}
                    />
                  </div>
                  <p className="text-xs mt-2.5 text-white/40">
                    {budgetLeft >= 0
                      ? <>{formatMoney(budgetLeft)} left · {budgetPct.toFixed(0)}% used</>
                      : <span className="text-rose-300 font-semibold">{formatMoney(-budgetLeft)} over budget — time to slow down</span>}
                  </p>
                </div>
              </div>
            </section>

            {/* Weekly chart */}
            <section className="rounded-[28px] bg-white border border-slate-200/70 shadow-sm p-6 animate-fadeUp" style={{ animationDelay: "180ms" }}>
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-display text-lg font-bold text-slate-900">Spending rhythm</h2>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Expenses</span>
              </div>
              <WeeklyChart transactions={txs} />
            </section>

            {/* Transactions */}
            <section className="rounded-[28px] bg-white border border-slate-200/70 shadow-sm overflow-hidden animate-fadeUp" style={{ animationDelay: "240ms" }}>
              <div className="p-6 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <ReceiptText className="h-5 w-5 text-slate-400" /> Transactions
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">{filtered.length} of {txs.length} shown</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value as typeof sort)}
                        className="appearance-none rounded-full border border-slate-200 bg-white pl-4 pr-9 py-2 text-xs font-semibold text-slate-600 focus:border-lime-500 transition-all cursor-pointer"
                      >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="highest">Highest amount</option>
                        <option value="lowest">Lowest amount</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    </div>
                    <button onClick={exportCSV} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:text-slate-900 transition-all">
                      <Download className="h-3.5 w-3.5" /> Export
                    </button>
                  </div>
                </div>

                {/* Type + period filters */}
                <div className="flex flex-wrap items-center gap-2 mt-5">
                  <div className="flex gap-1 p-1 bg-slate-100 rounded-full">
                    {(["all", "expense", "income"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTypeFilter(t)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all ${typeFilter === t ? "bg-white shadow text-slate-900" : "text-slate-500 hover:text-slate-700"}`}
                      >
                        {t === "all" ? "All" : t + "s"}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1 p-1 bg-slate-100 rounded-full">
                    {(["all", "today", "week", "month"] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPeriod(p)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-all ${period === p ? "bg-white shadow text-slate-900" : "text-slate-500 hover:text-slate-700"}`}
                      >
                        {p === "all" ? "Any time" : p === "week" ? "7 days" : p}
                      </button>
                    ))}
                  </div>
                  {hasFilters && (
                    <button onClick={clearFilters} className="flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600 px-2 py-1.5">
                      <X className="h-3.5 w-3.5" /> Clear filters
                    </button>
                  )}
                </div>

                {/* Category chips */}
                <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                  <button
                    onClick={() => setCatFilter("all")}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${catFilter === "all" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
                  >
                    All categories
                  </button>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCatFilter(catFilter === c.id ? "all" : c.id)}
                      className={`shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${catFilter === c.id ? "text-white border-transparent" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
                      style={catFilter === c.id ? { background: c.color } : undefined}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: catFilter === c.id ? "#fff" : c.color }} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* List */}
              <div className="border-t border-slate-100">
                {filtered.length === 0 ? (
                  <div className="py-16 px-6 text-center">
                    <div className="mx-auto h-16 w-16 rounded-3xl bg-slate-100 flex items-center justify-center mb-4 animate-floatSlow">
                      <ReceiptText className="h-7 w-7 text-slate-400" />
                    </div>
                    <p className="font-display font-bold text-slate-900">No entries found</p>
                    <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto">
                      {hasFilters ? "Try adjusting your search or filters." : "Start tracking by adding your first expense."}
                    </p>
                    {hasFilters ? (
                      <button onClick={clearFilters} className="mt-5 rounded-full bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-800 transition-colors">Clear filters</button>
                    ) : (
                      <button onClick={openAdd} className="mt-5 rounded-full bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-2">
                        <Plus className="h-4 w-4 text-lime-400" /> Add your first entry
                      </button>
                    )}
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-50">
                    {filtered.map((tx, idx) => {
                      const cat = CATEGORIES.find((c) => c.id === tx.category);
                      const Icon = getCategoryIcon(cat?.icon ?? "Sparkles");
                      const isIncome = tx.type === "income";
                      return (
                        <li
                          key={tx.id}
                          className="group flex items-center gap-3.5 px-5 sm:px-6 py-4 hover:bg-slate-50/80 transition-colors animate-fadeUp"
                          style={{ animationDelay: `${Math.min(idx, 10) * 40}ms` }}
                        >
                          <div
                            className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 group-hover:-rotate-3"
                            style={{ background: cat?.bg ?? "#F1F5F9", color: cat?.color ?? "#64748B" }}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{tx.title}</p>
                            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>{cat?.label}</span>
                              <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                              <span>{formatDate(tx.date)}</span>
                              <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                              <span>{tx.payment}</span>
                              {tx.note && <span className="hidden sm:inline text-slate-300">· {tx.note}</span>}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`font-display font-bold tnum ${isIncome ? "text-emerald-600" : "text-slate-900"}`}>
                              {isIncome ? "+" : "−"}{formatMoney(tx.amount)}
                            </p>
                            <p className={`text-[10px] font-bold uppercase tracking-widest ${isIncome ? "text-emerald-500" : "text-slate-300"}`}>
                              {isIncome ? "Income" : "Expense"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleEdit(tx)} title="Edit" className="h-8 w-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-all">
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleDelete(tx)} title="Delete" className="h-8 w-8 rounded-full bg-white border border-rose-100 flex items-center justify-center text-rose-500 hover:bg-rose-50 hover:border-rose-200 transition-all">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          </div>

          {/* ---- Right column ---- */}
          <div className="lg:col-span-4 space-y-5">
            {/* Donut */}
            <section className="rounded-[28px] bg-white border border-slate-200/70 shadow-sm p-6 animate-fadeUp" style={{ animationDelay: "160ms" }}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-lg font-bold text-slate-900">Where it goes</h2>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">By category</span>
              </div>
              <DonutChart data={categoryTotals} total={expenseTotal} />
            </section>

            {/* Budgets */}
            <section className="rounded-[28px] bg-white border border-slate-200/70 shadow-sm p-6 animate-fadeUp" style={{ animationDelay: "220ms" }}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-lg font-bold text-slate-900">Category budgets</h2>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Monthly</span>
              </div>
              <div className="space-y-4">
                {CATEGORIES.filter((c) => c.budget > 0).map((c) => {
                  const spent = categoryTotals.find((t) => t.id === c.id)?.value ?? 0;
                  const pct = Math.min(100, (spent / c.budget) * 100);
                  const over = spent > c.budget;
                  return (
                    <div key={c.id}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-medium text-slate-700 flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                          {c.label}
                        </span>
                        <span className="tnum text-xs">
                          <span className={`font-bold ${over ? "text-rose-500" : "text-slate-900"}`}>{formatMoney(spent)}</span>
                          <span className="text-slate-400"> / {formatMoney(c.budget)}</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full progress-fill"
                          style={{ width: `${Math.max(pct, spent > 0 ? 4 : 0)}%`, background: over ? "#F43F5E" : c.color }}
                        />
                      </div>
                      {over && (
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-rose-500 mt-1.5">
                          <AlertTriangle className="h-3 w-3" /> {formatMoney(spent - c.budget)} over budget
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Insight card */}
            <section className="relative overflow-hidden rounded-[28px] bg-lime-400 p-6 shadow-lg shadow-lime-200 animate-fadeUp" style={{ animationDelay: "280ms" }}>
              <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
              <div className="relative">
                <div className="flex items-center gap-2 text-slate-900/60 text-[11px] font-bold uppercase tracking-widest">
                  <Flame className="h-4 w-4" /> Smart insight
                </div>
                {topCategory ? (
                  <>
                    <p className="font-display text-xl font-bold text-slate-900 leading-snug mt-3">
                      {topCategory.cat?.label} is your biggest category at {topCategory.pct.toFixed(0)}% of spending.
                    </p>
                    <p className="text-sm text-slate-800/70 mt-2 leading-relaxed">
                      You've spent {formatMoney(topCategory.value)} there so far. Small trims here move the needle the most.
                    </p>
                  </>
                ) : (
                  <p className="font-display text-xl font-bold text-slate-900 leading-snug mt-3">Add an expense to unlock insights.</p>
                )}
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div className="rounded-2xl bg-slate-950/90 text-white px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Avg / day</p>
                    <p className="font-display font-bold tnum mt-0.5">{formatMoney(expenseTotal / Math.max(new Date().getDate(), 1))}</p>
                  </div>
                  <div className="rounded-2xl bg-white/70 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Projected month</p>
                    <p className="font-display font-bold text-slate-900 tnum mt-0.5">{formatMoney((expenseTotal / Math.max(new Date().getDate(), 1)) * 30)}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Tip / footer card */}
            <section className="rounded-[28px] bg-white border border-slate-200/70 shadow-sm p-6 animate-fadeUp" style={{ animationDelay: "320ms" }}>
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Pro tip</p>
              <p className="text-sm text-slate-600 leading-relaxed mt-2">
                Try the <span className="font-semibold text-slate-900">50 / 30 / 20 rule</span>: 50% needs, 30% wants, 20% savings. Your current savings rate is{" "}
                <span className="font-bold text-emerald-600">{savingsRate.toFixed(0)}%</span> — {savingsRate >= 20 ? "right on target." : "a little below the 20% goal."}
              </p>
              <button onClick={openAdd} className="mt-4 w-full rounded-2xl bg-slate-900 text-white py-3 text-sm font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
                <Plus className="h-4 w-4 text-lime-400" /> Log today's spending
              </button>
            </section>
          </div>
        </div>

        <footer className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>Mintly — track every dollar, beautifully. Data is stored locally in your browser.</p>
          <p className="font-medium">Built with React · Tailwind CSS · Lucide</p>
        </footer>
      </div>

      {/* Modal */}
      <AddModal open={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} onSave={handleSave} editing={editing} />

      {/* Toast */}
      {toast && (
        <div key={toast.id} className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] animate-toastIn">
          <div className="flex items-center gap-3 bg-slate-900 text-white pl-4 pr-2 py-2 rounded-full shadow-2xl shadow-slate-400/40 max-w-[92vw]">
            <CheckCircle2 className="h-4.5 w-4.5 text-lime-400 shrink-0" />
            <span className="text-sm font-medium truncate">{toast.msg}</span>
            {toast.undo && (
              <button
                onClick={() => { toast.undo?.(); setToast(null); }}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors shrink-0"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            )}
            <button onClick={() => setToast(null)} className="h-7 w-7 rounded-full hover:bg-white/10 flex items-center justify-center shrink-0">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
