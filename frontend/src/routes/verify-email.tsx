import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { FormError, primaryButton } from "@/components/app/auth-fields";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, errorMessage } from "@/lib/api/client";
import { refreshSession, useOptionalSession } from "@/lib/auth/session";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/verify-email")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  head: () =>
    pageHead("Confirm your email", "Confirm the email address on your MemberFund account."),
  component: VerifyPage,
});

function VerifyPage() {
  const { token } = Route.useSearch();
  const auth = useOptionalSession();
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(token ? "" : "This confirmation link is incomplete.");

  // Confirmed on a click, so that mail scanners opening the link don't use it up.
  async function confirm() {
    setPending(true);
    setFailure("");
    try {
      await api.post("/auth/verify-email", { token }, { auth: false });
      if (auth.status === "authenticated") await refreshSession();
      setDone(true);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title={done ? "Email confirmed" : "Confirm your email"}
      subtitle={done ? "Thank you. Your address is verified." : "One click and you're done."}
    >
      <div className="space-y-4">
        <FormError message={failure} />
        {done ? (
          <Link to="/login" className={primaryButton}>
            Continue <ArrowRight className="size-4" />
          </Link>
        ) : (
          <button onClick={confirm} disabled={pending || !token} className={primaryButton}>
            {pending ? "Confirming…" : "Confirm my email"}
          </button>
        )}
      </div>
    </AuthLayout>
  );
}
