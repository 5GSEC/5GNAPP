import type { ReactNode } from "react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";

import { createQueryClient } from "./api";
import { AnalysisProvider } from "./pages/issues/analysis/AnalysisProvider";
import { ColorModeProvider } from "./theme/ColorModeContext";

const defaultQueryClient = createQueryClient();

/**
 * App-wide state: server data cache, color mode / theme, and MobiLLM analyses
 * (kept here so they survive navigating away from the Issues page).
 * Tests pass their own QueryClient.
 */
export function AppProviders({
  children,
  queryClient = defaultQueryClient,
}: {
  children: ReactNode;
  queryClient?: QueryClient;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <ColorModeProvider>
        <AnalysisProvider>{children}</AnalysisProvider>
      </ColorModeProvider>
    </QueryClientProvider>
  );
}
