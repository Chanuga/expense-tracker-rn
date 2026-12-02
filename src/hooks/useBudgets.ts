import { Category } from "@/components/AddExpenseDialog";
import { budgetsService } from "@/services/budgets";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const budgetKeys = {
  all: ["budgets"] as const,
};

export function useBudgets() {
  return useQuery({
    queryKey: budgetKeys.all,
    queryFn: () => budgetsService.getAll(),
  });
}

export function useSetBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ category, limit }: { category: Category; limit: number }) =>
      budgetsService.setLimit(category, limit),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
  });
}
