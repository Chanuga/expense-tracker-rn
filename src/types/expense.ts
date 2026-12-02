import { Category } from "@/components/AddExpenseDialog";

export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: Category;
  date: string; // YYYY-MM-DD
};

export type NewExpense = Omit<Expense, "id">;

export type CategoryStat = {
  category: Category;
  amount: number;
  percent: number;
};

export type MonthStats = {
  month: string;
  total: number;
  count: number;
  avgPerDay: number;
  byCategory: CategoryStat[];
  weekly: number[];
};
