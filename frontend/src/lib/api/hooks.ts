import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errorMessage, type Query } from "@/lib/api/client";
import type { CoopSettings } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/session";
import { formatMoney, todayIn } from "@/lib/format";

/** Keys include the user and cooperative, so switching never shows another one's data. */
function useScope() {
  const auth = useAuth();
  if (auth.status !== "authenticated") return null;
  return `${auth.session.user.id}:${auth.session.activeMembership?.id ?? "-"}`;
}

type Extra = { enabled?: boolean; refetchInterval?: number | false; staleTime?: number };

export function useApi<T>(path: string, query?: Query, extra: Extra = {}) {
  const scope = useScope();
  return useQuery({
    queryKey: ["api", scope, path, query ?? {}],
    queryFn: () => api.get<T>(path, query),
    ...extra,
    enabled: scope !== null && (extra.enabled ?? true),
    placeholderData: keepPreviousData,
  });
}

export function usePaged<T>(path: string, query: Query, extra: Extra = {}) {
  const scope = useScope();
  return useQuery({
    queryKey: ["api", scope, "paged", path, query],
    queryFn: () => api.page<T>(path, query),
    ...extra,
    enabled: scope !== null && (extra.enabled ?? true),
    placeholderData: keepPreviousData,
  });
}

export function usePublic<T>(path: string) {
  return useQuery({
    queryKey: ["public", path],
    queryFn: () => api.get<T>(path, undefined, { auth: false }),
    staleTime: 10 * 60_000,
  });
}

/** Runs a change, then refreshes everything on screen so all figures agree. */
export function useAction<V = void, R = unknown>(
  run: (value: V) => Promise<R>,
  options: { success?: string; onDone?: (result: R) => void } = {},
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: async (result) => {
      if (options.success) toast.success(options.success);
      options.onDone?.(result);
      await client.invalidateQueries({ queryKey: ["api"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** Refreshes on-screen data after a change made outside `useAction`. */
export function useRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["api"] });
}

export const useCoopSettings = (enabled = true) =>
  useApi<CoopSettings>("/coop/settings", undefined, { enabled, staleTime: 5 * 60_000 });

export function useCurrency() {
  const auth = useAuth();
  return auth.status === "authenticated"
    ? (auth.session.activeMembership?.cooperative.currency ?? "RWF")
    : "RWF";
}

export function useMoney() {
  const currency = useCurrency();
  return (value: number | null | undefined) => formatMoney(value ?? 0, currency);
}

/** Today's date in the cooperative's time zone, as the API expects it. */
export function useToday() {
  const auth = useAuth();
  const settings = useCoopSettings(
    auth.status === "authenticated" && auth.session.activeMembership !== null,
  );
  return todayIn(settings.data?.timezone ?? "Africa/Kigali");
}

export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
