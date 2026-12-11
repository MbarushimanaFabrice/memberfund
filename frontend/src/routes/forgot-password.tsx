import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, ArrowLeft } from "lucide-react";
import { AuthField, FormError, isEmail, primaryButton } from "@/components/app/auth-fields";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, errorMessage } from "@/lib/api/client";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — MemberFund" },
      { name: "description", content: "Reset your MemberFund password securely." },
    ],
  }),
  component: ForgotPage,
});

function ForgotPage() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!isEmail(email)) return setFailure("Enter a valid email address.");
    setPending(true);
    setFailure("");
    try {
      await api.post("/auth/forgot-password", { email }, { auth: false });
      setSent(true);
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={
        sent
          ? "If we know that address, a reset link is on its way."
          : "Enter your email and we'll send you a reset link."
      }
    >
      {!sent ? (
        <form onSubmit={submit} method="post" className="space-y-4" noValidate>
          <FormError message={failure} />
          <AuthField
            label="Email"
            name="email"
            type="email"
            placeholder="you@coop.rw"
            autoComplete="email"
          />
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "Sending…" : "Send reset link"} <ArrowRight className="size-4" />
          </button>
        </form>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-4"
        >
          <div className="mx-auto size-16 rounded-full bg-success/15 text-success grid place-items-center">
            <Check className="size-7" />
          </div>
          <p className="mt-5 text-muted-foreground">
            If an account exists for that email, you'll receive a password reset link within a few
            minutes.
          </p>
          <button
            onClick={() => setSent(false)}
            className="mt-6 text-success font-semibold text-sm hover:underline"
          >
            Use a different email
          </button>
        </motion.div>
      )}

      <Link
        to="/login"
        className="mt-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>
    </AuthLayout>
  );
}
