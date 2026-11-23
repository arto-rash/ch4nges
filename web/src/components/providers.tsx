"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useState } from "react";
import { Toaster } from "sonner";
import { useTheme } from "@/lib/theme";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } },
      }),
  );
  const [theme] = useTheme();
  return (
    <QueryClientProvider client={client}>
      <Tooltip.Provider delayDuration={250}>
        {children}
        <Toaster
          theme={theme}
          position="bottom-right"
          toastOptions={{
            style: { background: "var(--panel)", color: "var(--text)", border: "1px solid var(--line-strong)", borderRadius: 10, fontFamily: "var(--font-sans)" },
          }}
        />
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}
