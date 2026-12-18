export type TxType = "expense" | "income";

export interface Transaction {
  id: string;
  title: string;
  amount: number; // always positive, type determines sign
  category: string;
  type: TxType;
  date: string; // ISO yyyy-mm-dd
  note?: string;
  payment: string;
}

export interface Category {
  id: string;
  label: string;
  color: string; // hex
  bg: string; // tailwind bg class-ish hex for icon bg
  budget: number; // monthly budget
  icon: string; // lucide icon key
}
