import { Category } from "@/components/AddExpenseDialog";
import { apiClient } from "@/lib/api";

export type Budgets = Record<Category, number>;

export const budgetsService = {
  getAll: () => apiClient.get<Budgets>("/budgets").then((res) => res.data),

  setLimit: (category: Category, limit: number) =>
    apiClient
      .put<{
        category: Category;
        limit: number;
      }>(`/budgets/${category}`, { limit })
      .then((res) => res.data),
};
