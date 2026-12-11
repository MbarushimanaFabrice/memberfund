import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthField, FormError, primaryButton } from "@/components/app/auth-fields";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, errorMessage } from "@/lib/api/client";
import { clearSession } from "@/lib/auth/session";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () => pageHead("Choose a new password", "Set a new password for your MemberFund account."),
  component: ResetPage,
});

function ResetPage() {
  const { token } = Route.useSearch();
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(
    token ? "" : "This reset link is incomplete. Request a new one.",
  );

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const newPassword = String(data.get("password") ?? "");
    if (newPassword.length < 8) return setFailure("Password must be at least 8 characters.");
    if (newPassword !== data.get("confirm")) return setFailure("The passwords don't match.");
    setPending(true);
    setFailure("");
    try {
      await api.post("/auth/reset-password", { token, newPassword }, { auth: false });
      // A reset signs every device out.
      clearSession();
      setDone(true);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title={done ? "Password changed" : "Choose a new password"}
      subtitle={done ? "You can now sign in with your new password." : "Use at least 8 characters."}
    >
      {done ? (
        <Link to="/login" className={primaryButton}>
          Sign in <ArrowRight className="size-4" />
        </Link>
      ) : (
        <form onSubmit={submit} method="post" className="space-y-4" noValidate>
          <FormError message={failure} />
          <AuthField
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
          />
          <AuthField
            label="Confirm password"
            name="confirm"
            type="password"
            autoComplete="new-password"
          />
          <button type="submit" disabled={pending || !token} className={primaryButton}>
            {pending ? "Saving…" : "Save password"}
          </button>
          <Link
            to="/forgot-password"
            className="block text-center text-sm text-success hover:underline"
          >
            Request a new link
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}
