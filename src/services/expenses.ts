import { apiClient } from "@/lib/api";
import type { Expense, NewExpense } from "@/types/expense";

export const expensesService = {
  getAll: (month?: string) =>
    apiClient
      .get<Expense[]>("/expenses", { params: month ? { month } : undefined })
      .then((res) => res.data),

  create: (expense: NewExpense) =>
    apiClient.post<Expense>("/expenses", expense).then((res) => res.data),

  remove: (id: string) =>
    apiClient.delete(`/expenses/${id}`).then(() => undefined),
};
