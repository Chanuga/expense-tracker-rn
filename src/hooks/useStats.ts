import { statsService } from "@/services/stats";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export const statsKeys = {
  all: ["stats"] as const,
  month: (month: string) => ["stats", month] as const,
};

export function useStats(month: string) {
  return useQuery({
    queryKey: statsKeys.month(month),
    queryFn: () => statsService.getMonth(month),
    placeholderData: keepPreviousData, // keeps the old numbers on screen while the next month loads
  });
}
