import {
  UtensilsCrossed, Car, ShoppingBag, Zap, Clapperboard,
  HeartPulse, Home, Briefcase, Sparkles, ArrowDownLeft, ArrowUpRight,
  type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  UtensilsCrossed, Car, ShoppingBag, Zap, Clapperboard,
  HeartPulse, Home, Briefcase, Sparkles,
};

export function getCategoryIcon(name: string): LucideIcon {
  return MAP[name] ?? Sparkles;
}

export function TypeIcon({ type, className }: { type: "expense" | "income"; className?: string }) {
  return type === "income"
    ? <ArrowDownLeft className={className} />
    : <ArrowUpRight className={className} />;
}
