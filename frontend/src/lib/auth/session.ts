import { useEffect, useSyncExternalStore } from "react";
import { api, ApiError, setAccessToken, setSessionRenewer } from "@/lib/api/client";
import type { Session, SessionPayload } from "@/lib/api/types";

export type AuthState =
  { status: "loading" } | { status: "anonymous" } | { status: "authenticated"; session: Session };

const LOADING: AuthState = { status: "loading" };
const SIGNED_IN_HINT = "memberfund-signed-in";

let state: AuthState = LOADING;
const listeners = new Set<() => void>();

function set(next: AuthState) {
  state = next;
  listeners.forEach((listener) => listener());
}

const hint = (value?: boolean) => {
  if (typeof window === "undefined") return false;
  if (value === true) localStorage.setItem(SIGNED_IN_HINT, "1");
  if (value === false) localStorage.removeItem(SIGNED_IN_HINT);
  return localStorage.getItem(SIGNED_IN_HINT) === "1";
};

export function applySession(payload: SessionPayload) {
  const { accessToken, expiresIn: _expiresIn, ...session } = payload;
  setAccessToken(accessToken);
  hint(true);
  set({ status: "authenticated", session });
  return session;
}

export function clearSession() {
  setAccessToken(null);
  hint(false);
  set({ status: "anonymous" });
}

let pending: Promise<boolean> | null = null;

/** Gets a new access token from the refresh cookie. Parallel callers share one request. */
export function refreshSession(): Promise<boolean> {
  const run = async () => {
    try {
      applySession(
        await api.post<SessionPayload>("/auth/refresh", undefined, {
          auth: false,
          headers: { "X-Requested-With": "memberfund" },
        }),
      );
      return true;
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403))
        clearSession();
      else if (state.status === "loading") set({ status: "anonymous" });
      return false;
    }
  };
  // The cookie changes on every use, so tabs must take turns.
  pending ??= (
    navigator.locks ? navigator.locks.request("memberfund-refresh", run) : run()
  ).finally(() => {
    pending = null;
  }) as Promise<boolean>;
  return pending;
}

setSessionRenewer(refreshSession);

export function useAuth(): AuthState {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => LOADING,
  );
  useEffect(() => {
    if (state.status === "loading") void refreshSession();
  }, []);
  return current;
}

/** For pages inside a guard, where a session is guaranteed. */
export function useSession(): Session {
  const auth = useAuth();
  if (auth.status !== "authenticated") throw new Error("useSession used outside a guarded page");
  return auth.session;
}

/** For public pages: only asks the server if this browser has signed in before. */
export function useOptionalSession(): AuthState {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => LOADING,
  );
  useEffect(() => {
    if (state.status !== "loading") return;
    if (hint()) void refreshSession();
    else set({ status: "anonymous" });
  }, []);
  return current;
}

export function useCan() {
  const auth = useAuth();
  const held = auth.status === "authenticated" ? auth.session.permissions : [];
  return (permission: string) => held.includes(permission);
}

export const login = async (email: string, password: string, rememberMe: boolean) =>
  applySession(
    await api.post<SessionPayload>("/auth/login", { email, password, rememberMe }, { auth: false }),
  );

export async function logout() {
  await api.post("/auth/logout").catch(() => undefined);
  clearSession();
}

export const switchCooperative = async (membershipId: string) =>
  applySession(await api.post<SessionPayload>("/auth/switch-cooperative", { membershipId }));

/** Reloads who the user is, for example after a role or profile change. */
export async function reloadSession() {
  await refreshSession();
}

export function homeFor(session: Session): string {
  const coop = session.activeMembership?.cooperative;
  if (session.defaultPortal === "platform") return "/platform";
  if (session.defaultPortal === "select-cooperative") return "/select-cooperative";
  if (coop && coop.status !== "active" && coop.status !== "deactivated")
    return "/select-cooperative";
  return `/${session.defaultPortal}`;
}

/** Only follow redirects that stay inside this app. */
export const safeRedirect = (value: unknown) =>
  typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : undefined;
