import { apiClient } from "@/lib/api";
import type { MonthStats } from "@/types/expense";

export const statsService = {
  getMonth: (month: string) =>
    apiClient
      .get<MonthStats>("/stats", { params: { month } })
      .then((res) => res.data),
};
