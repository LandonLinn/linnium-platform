"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useBusiness } from "@/components/business-provider";

/**
 * One change to the open business. Afterwards everything about the business is
 * loaded again, because most changes also show up in Activity, the sidebar
 * and the bill.
 */
export function useSave<Input, Result>({
  save,
  into,
  onSaved,
}: {
  save: (businessId: string, input: Input) => Promise<Result>;
  /** The query whose data the answer replaces, so the page updates at once. */
  into?: (businessId: string) => readonly unknown[];
  onSaved?: (result: Result, input: Input) => void;
}) {
  const { business } = useBusiness();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => save(business.id, input),
    onSuccess: (result, input) => {
      if (into) queryClient.setQueryData(into(business.id), result);
      void queryClient.invalidateQueries({
        queryKey: ["business", business.id],
      });
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      onSaved?.(result, input);
    },
  });
}
