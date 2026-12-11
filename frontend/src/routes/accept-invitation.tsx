import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthField, FormError, primaryButton } from "@/components/app/auth-fields";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, errorMessage } from "@/lib/api/client";
import type { SessionPayload } from "@/lib/api/types";
import { applySession, homeFor } from "@/lib/auth/session";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/accept-invitation")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () => pageHead("Accept your invitation", "Join your cooperative on MemberFund."),
  component: AcceptPage,
});

function AcceptPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(token ? "" : "This invitation link is incomplete.");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password && password.length < 8)
      return setFailure("Password must be at least 8 characters.");
    if (password !== String(data.get("confirm") ?? ""))
      return setFailure("The passwords don't match.");
    setPending(true);
    setFailure("");
    try {
      const session = applySession(
        await api.post<SessionPayload>(
          "/auth/accept-invitation",
          { token, password: password || undefined },
          { auth: false },
        ),
      );
      await navigate({ to: homeFor(session) });
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Accept your invitation"
      subtitle="Choose a password. If you already have a MemberFund account, leave both fields empty."
    >
      <form onSubmit={submit} method="post" className="space-y-4" noValidate>
        <FormError message={failure} />
        <AuthField label="Password" name="password" type="password" autoComplete="new-password" />
        <AuthField
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
        />
        <button type="submit" disabled={pending || !token} className={primaryButton}>
          {pending ? "Joining…" : "Join cooperative"} <ArrowRight className="size-4" />
        </button>
        <Link
          to="/login"
          className="block text-center text-sm text-muted-foreground hover:underline"
        >
          Back to sign in
        </Link>
      </form>
    </AuthLayout>
  );
}
