import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Loading } from "@/components/app/states";
import type { Portal, Session } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/session";

/** `null` when allowed, otherwise where to send the visitor. */
function redirectFor(session: Session, portal: Portal): string | null {
  if (portal === "platform") return session.user.isPlatformAdmin ? null : "/403";
  const membership = session.activeMembership;
  if (!membership) return session.user.isPlatformAdmin ? "/platform" : "/select-cooperative";
  const status = membership.cooperative.status;
  if (status !== "active" && status !== "deactivated") return "/select-cooperative";
  if (portal === "member") return null;
  // Staff with specific permissions (loan officer, treasurer…) use the pages those allow.
  return session.permissions.length > 0 ? null : "/403";
}

/**
 * Keeps a portal behind sign-in. The session only exists in the browser, so the server renders a
 * skeleton and no private data. The API enforces every permission regardless.
 */
export function Guard({ portal, children }: { portal: Portal; children: ReactNode }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const target =
    auth.status === "authenticated"
      ? redirectFor(auth.session, portal)
      : auth.status === "anonymous"
        ? "/login"
        : null;

  useEffect(() => {
    if (!target) return;
    void navigate({
      to: target,
      search: target === "/login" ? { redirect: path } : undefined,
      replace: true,
    });
  }, [target, navigate, path]);

  if (auth.status !== "authenticated" || target)
    return (
      <div className="max-w-3xl mx-auto p-8">
        <Loading rows={5} />
      </div>
    );
  // Remount on a cooperative switch so no screen keeps the previous one's local state.
  return <div key={auth.session.activeMembership?.id ?? "platform"}>{children}</div>;
}
