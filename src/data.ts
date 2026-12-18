import type { Category, Transaction } from "./types";

export const CATEGORIES: Category[] = [
  { id: "food", label: "Food & Dining", color: "#FF6B35", bg: "#FFF1E8", budget: 600, icon: "UtensilsCrossed" },
  { id: "transport", label: "Transport", color: "#3B82F6", bg: "#EFF6FF", budget: 300, icon: "Car" },
  { id: "shopping", label: "Shopping", color: "#8B5CF6", bg: "#F5F3FF", budget: 500, icon: "ShoppingBag" },
  { id: "bills", label: "Bills & Utilities", color: "#F59E0B", bg: "#FFFBEB", budget: 450, icon: "Zap" },
  { id: "entertainment", label: "Entertainment", color: "#EC4899", bg: "#FDF2F8", budget: 250, icon: "Clapperboard" },
  { id: "health", label: "Health", color: "#10B981", bg: "#ECFDF5", budget: 200, icon: "HeartPulse" },
  { id: "housing", label: "Housing", color: "#6366F1", bg: "#EEF2FF", budget: 1200, icon: "Home" },
  { id: "income", label: "Income", color: "#22C55E", bg: "#F0FDF4", budget: 0, icon: "Briefcase" },
  { id: "other", label: "Other", color: "#64748B", bg: "#F1F5F9", budget: 200, icon: "Sparkles" },
];

export const PAYMENTS = ["Card", "Cash", "UPI / Transfer", "Wallet"];

function iso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function seedTransactions(): Transaction[] {
  return [
    { id: "s1", title: "Monthly Salary — Acme Studio", amount: 4200, category: "income", type: "income", date: iso(1), payment: "UPI / Transfer", note: "June payroll" },
    { id: "s2", title: "Rent — Greenview Apartment", amount: 1150, category: "housing", type: "expense", date: iso(1), payment: "UPI / Transfer" },
    { id: "s3", title: "Whole Foods Market", amount: 86.4, category: "food", type: "expense", date: iso(0), payment: "Card" },
    { id: "s4", title: "Uber — Airport ride", amount: 42, category: "transport", type: "expense", date: iso(0), payment: "Wallet" },
    { id: "s5", title: "Blue Bottle Coffee", amount: 12.5, category: "food", type: "expense", date: iso(0), payment: "Card" },
    { id: "s6", title: "Electricity Bill — June", amount: 94.2, category: "bills", type: "expense", date: iso(2), payment: "Card" },
    { id: "s7", title: "Zara — Summer collection", amount: 129, category: "shopping", type: "expense", date: iso(2), payment: "Card" },
    { id: "s8", title: "Netflix Subscription", amount: 15.99, category: "entertainment", type: "expense", date: iso(3), payment: "Card" },
    { id: "s9", title: "Freelance Project — Logo Design", amount: 650, category: "income", type: "income", date: iso(3), payment: "UPI / Transfer" },
    { id: "s10", title: "Chipotle Bowl", amount: 14.8, category: "food", type: "expense", date: iso(3), payment: "Wallet" },
    { id: "s11", title: "Shell — Fuel", amount: 58, category: "transport", type: "expense", date: iso(4), payment: "Card" },
    { id: "s12", title: "Pharmacy — Vitamins & Care", amount: 36.5, category: "health", type: "expense", date: iso(4), payment: "Cash" },
    { id: "s13", title: "Amazon — Books & Gadgets", amount: 74.3, category: "shopping", type: "expense", date: iso(5), payment: "Card" },
    { id: "s14", title: "Internet Bill — Fiber 1Gbps", amount: 59.99, category: "bills", type: "expense", date: iso(5), payment: "UPI / Transfer" },
    { id: "s15", title: "Dinner with friends — Sakurai", amount: 68, category: "food", type: "expense", date: iso(6), payment: "Card" },
    { id: "s16", title: "Cinema — Dune: Part Two", amount: 28, category: "entertainment", type: "expense", date: iso(6), payment: "Wallet" },
    { id: "s17", title: "Gym Membership", amount: 45, category: "health", type: "expense", date: iso(6), payment: "Card" },
    { id: "s18", title: "Metro Card Top-up", amount: 30, category: "transport", type: "expense", date: iso(6), payment: "Wallet" },
  ];
}

export const MONTHLY_BUDGET = 3500;

export function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatMoneyFull(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatDate(isoDate: string): string {
  const d = new Date(isoDate + "T12:00:00");
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(d, today)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() !== today.getFullYear() ? "numeric" : undefined });
}
