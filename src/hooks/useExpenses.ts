import { expensesService } from "@/services/expenses";
import { useQuery } from "@tanstack/react-query";

export const expenseKeys = {
  all: ["expenses"] as const,
  month: (month: string) => ["expenses", month] as const,
};

export function useExpenses(month?: string) {
  return useQuery({
    queryKey: month ? expenseKeys.month(month) : expenseKeys.all,
    queryFn: () => expensesService.getAll(month),
  });
}
