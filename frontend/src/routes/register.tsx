import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { AuthField, FormError, isEmail, primaryButton } from "@/components/app/auth-fields";
import { Loading } from "@/components/app/states";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, errorMessage } from "@/lib/api/client";
import { usePublic } from "@/lib/api/hooks";
import type { Plan, SessionPayload } from "@/lib/api/types";
import { applySession, homeFor, useOptionalSession } from "@/lib/auth/session";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Register your cooperative — MemberFund" },
      {
        name: "description",
        content: "Create your cooperative workspace on MemberFund in three quick steps.",
      },
    ],
  }),
  component: RegisterPage,
});

const steps = ["Cooperative", "Admin account", "Choose plan"];

const empty = {
  name: "",
  registrationNumber: "",
  location: "",
  type: "sacco",
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirm: "",
};
type Values = typeof empty;
type Errors = Partial<Record<keyof Values, string>>;

function check(step: number, v: Values): Errors {
  const errors: Errors = {};
  if (step === 0) {
    if (v.name.trim().length < 3) errors.name = "Enter the cooperative's name.";
    if (v.location.trim().length < 2) errors.location = "Enter a location.";
    if (v.registrationNumber.trim().length === 1)
      errors.registrationNumber = "That looks too short.";
  }
  if (step === 1) {
    if (v.fullName.trim().length < 2) errors.fullName = "Enter your full name.";
    if (!isEmail(v.email.trim())) errors.email = "Enter a valid email address.";
    if (v.phone.trim().length < 6) errors.phone = "Enter a phone number.";
    if (v.password.length < 8) errors.password = "Password must be at least 8 characters.";
    if (v.confirm !== v.password) errors.confirm = "The passwords don't match.";
  }
  return errors;
}

function RegisterPage() {
  const navigate = useNavigate();
  const auth = useOptionalSession();
  const plans = usePublic<Plan[]>("/public/plans");
  const [step, setStep] = useState(0);
  const [plan, setPlan] = useState("");
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState(false);
  const planCode =
    plan || plans.data?.find((p) => p.highlight)?.code || plans.data?.[0]?.code || "";

  useEffect(() => {
    if (auth.status === "authenticated")
      void navigate({ to: homeFor(auth.session), replace: true });
  }, [auth, navigate]);

  const bind = (key: keyof Values) => ({
    value: values[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [key]: e.target.value })),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = check(step, values);
    setErrors(found);
    setFailure("");
    if (Object.keys(found).length) return;
    if (step < steps.length - 1) return setStep(step + 1);
    if (!planCode) return;
    setPending(true);
    try {
      applySession(
        await api.post<SessionPayload>(
          "/auth/register-cooperative",
          {
            cooperative: {
              name: values.name.trim(),
              registrationNumber: values.registrationNumber.trim() || undefined,
              location: values.location.trim(),
              type: values.type,
            },
            admin: {
              fullName: values.fullName.trim(),
              email: values.email.trim(),
              phone: values.phone.trim(),
              password: values.password,
            },
            planCode,
          },
          { auth: false },
        ),
      );
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthLayout
      title="Register your cooperative"
      subtitle="Three quick steps. A platform administrator then approves your workspace."
    >
      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex-1 flex items-center gap-2" title={s}>
            <div
              className={`size-7 rounded-full grid place-items-center text-xs font-semibold transition ${
                i < step
                  ? "bg-success text-success-foreground"
                  : i === step
                    ? "bg-navy text-primary-foreground"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 rounded ${i < step ? "bg-success" : "bg-muted"}`} />
            )}
          </div>
        ))}
      </div>

      <form onSubmit={submit} method="post" noValidate>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {step === 0 && (
              <>
                <AuthField label="Cooperative name" placeholder="Umurimo SACCO" {...bind("name")} />
                <AuthField
                  label="Registration number (optional)"
                  placeholder="RW-SACCO-001234"
                  {...bind("registrationNumber")}
                />
                <AuthField label="Location" placeholder="Kigali, Rwanda" {...bind("location")} />
                <div>
                  <label htmlFor="type" className="block text-sm font-medium mb-1.5">
                    Type
                  </label>
                  <select
                    id="type"
                    value={values.type}
                    onChange={(e) => setValues((v) => ({ ...v, type: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:outline-none focus:border-success focus:ring-4 focus:ring-success/15"
                  >
                    <option value="sacco">SACCO</option>
                    <option value="cooperative">Cooperative</option>
                    <option value="savings_club">Savings club</option>
                  </select>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <AuthField
                  label="Full name"
                  placeholder="Jean-Bosco Habimana"
                  autoComplete="name"
                  {...bind("fullName")}
                />
                <AuthField
                  label="Email"
                  type="email"
                  placeholder="admin@coop.rw"
                  autoComplete="email"
                  {...bind("email")}
                />
                <AuthField
                  label="Phone"
                  placeholder="+250 788 555 012"
                  autoComplete="tel"
                  {...bind("phone")}
                />
                <AuthField
                  label="Password"
                  type="password"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  {...bind("password")}
                />
                <AuthField
                  label="Confirm password"
                  type="password"
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  {...bind("confirm")}
                />
              </>
            )}

            {step === 2 && !plans.data && <Loading rows={2} />}
            {step === 2 && plans.data && (
              <div className="grid sm:grid-cols-3 gap-3">
                {plans.data.map((p) => {
                  const active = planCode === p.code;
                  return (
                    <button
                      type="button"
                      key={p.code}
                      aria-pressed={active}
                      onClick={() => setPlan(p.code)}
                      className={`text-left p-5 rounded-2xl border-2 transition ${
                        active
                          ? "border-success bg-success/5 shadow-soft"
                          : "border-border hover:border-success/40"
                      }`}
                    >
                      <p className="font-display font-bold text-lg">{p.name}</p>
                      <p className="font-mono font-bold mt-1">
                        {p.price === 0 ? "Free" : formatMoney(p.price, p.currency)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {p.maxMembers ? `Up to ${p.maxMembers} members` : "Unlimited members"}
                        {p.price > 0 ? " · per month" : ""}
                      </p>
                      {active && (
                        <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-success">
                          <Check className="size-3" /> Selected
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-4">
          <FormError
            message={failure || (plans.isError && step === 2 ? errorMessage(plans.error) : "")}
          />
        </div>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || pending}
            className="px-5 py-3 rounded-full border border-border font-medium hover:bg-muted transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <ArrowLeft className="size-4" /> Back
          </button>
          {step < steps.length - 1 ? (
            <button
              key="next"
              type="submit"
              className="flex-1 sm:flex-none px-6 py-3 rounded-full bg-navy text-primary-foreground font-semibold hover:opacity-90 transition flex items-center justify-center gap-2"
            >
              Continue <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              key="create"
              type="submit"
              disabled={pending || !planCode}
              className={cn(primaryButton, "flex-1 sm:flex-none sm:w-auto px-6 py-3")}
            >
              {pending ? "Creating…" : "Create cooperative"} <Check className="size-4" />
            </button>
          )}
        </div>
      </form>

      <p className="text-sm text-center text-muted-foreground pt-6">
        Already have an account?{" "}
        <Link to="/login" className="text-success font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
