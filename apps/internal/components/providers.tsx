"use client";

import { ApiError } from "@linnium/api-client/client";
import { ToastProvider } from "@linnium/ui";
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        // The session ended while the page was open. A reload lets the
        // middleware send them to sign in and back here afterwards.
        if (error instanceof ApiError && error.status === 401) {
          window.location.reload();
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Only retry what might work the second time.
        retry: (count, error) =>
          count < 2 && !(error instanceof ApiError && error.status < 500),
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
