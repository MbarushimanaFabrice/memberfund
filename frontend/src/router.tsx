import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { ApiError } from "@/lib/api/client";
import { routeTree } from "./routeTree.gen";

/**
 * Retry only failures that may pass on a second try (network drops, 5xx). A 4xx — above all
 * 429 "Too many requests" — fails the same way again, and every retry counts against the
 * API's rate limit, which kept people locked out.
 */
const shouldRetry = (failures: number, error: unknown) =>
  failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500);

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Data fetched in the last 30 s is reused when a page remounts or the tab regains focus,
        // instead of every query going back to the server.
        staleTime: 30_000,
        retry: shouldRetry,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
