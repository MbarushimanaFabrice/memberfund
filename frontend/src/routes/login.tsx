import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AuthField, FormError, isEmail, primaryButton } from "@/components/app/auth-fields";
import { GoogleButton } from "@/components/app/google-button";
import { MaintenanceNoticeCard } from "@/components/app/maintenance";
import { SESSION_ENDED_KEY } from "@/components/app/sessions";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, errorMessage } from "@/lib/api/client";
import type { SessionPayload } from "@/lib/api/types";
import { applySession, homeFor, login, safeRedirect, useOptionalSession } from "@/lib/auth/session";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: safeRedirect(search.redirect),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — MemberFund" },
      { name: "description", content: "Sign in to your MemberFund cooperative workspace." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const auth = useOptionalSession();
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState(false);
  const [endedElsewhere, setEndedElsewhere] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_ENDED_KEY)) {
      sessionStorage.removeItem(SESSION_ENDED_KEY);
      setEndedElsewhere(true);
    }
  }, []);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    void navigate({ to: redirect ?? homeFor(auth.session), replace: true });
  }, [auth, redirect, navigate]);

  async function attempt(action: () => Promise<unknown>) {
    setPending(true);
    setFailure("");
    try {
      await action();
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const next: typeof errors = {};
    if (!isEmail(email)) next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (next.email || next.password) return;
    void attempt(() => login(email, password, fd.get("remember") === "on"));
  }

  const google = (idToken: string) =>
    void attempt(async () =>
      applySession(
        await api.post<SessionPayload>(
          "/auth/google",
          { idToken, rememberMe: true },
          { auth: false },
        ),
      ),
    );

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your cooperative workspace.">
      {endedElsewhere && (
        <p
          role="status"
          className="mb-5 rounded-xl border border-border bg-muted p-4 text-sm text-foreground"
        >
          You were signed out because this session was ended from another device. Sign in again to
          continue.
        </p>
      )}
      <MaintenanceNoticeCard className="mb-5" />
      <form onSubmit={onSubmit} method="post" className="space-y-4" noValidate>
        <FormError message={failure} />
        <AuthField
          label="Email"
          name="email"
          type="email"
          placeholder="you@coop.rw"
          autoComplete="email"
          error={errors.email}
        />
        <AuthField
          label="Password"
          name="password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          error={errors.password}
          aside={
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-success hover:underline"
            >
              Forgot password?
            </Link>
          }
        />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="remember"
            className="size-4 rounded border-border accent-[var(--success)]"
          />
          Remember me on this device
        </label>

        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Signing in…" : "Sign in"} <ArrowRight className="size-4" />
        </button>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex-1 h-px bg-border" /> or continue with{" "}
          <span className="flex-1 h-px bg-border" />
        </div>

        <GoogleButton onToken={google} />

        <p className="text-sm text-center text-muted-foreground pt-2">
          Don't have an account?{" "}
          <Link to="/register" className="text-success font-semibold hover:underline">
            Register your cooperative
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
