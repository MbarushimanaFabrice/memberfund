import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, MapPin, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthField, FormError, isEmail, primaryButton } from "@/components/app/auth-fields";
import { Loading } from "@/components/app/states";
import { AuthLayout } from "@/components/site/AuthLayout";
import { api, ApiError, errorMessage } from "@/lib/api/client";
import { usePublic } from "@/lib/api/hooks";
import type { InvitationPreview, SessionPayload } from "@/lib/api/types";
import { applySession, useOptionalSession } from "@/lib/auth/session";
import { label } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/join/$token")({
  head: () => pageHead("Join a cooperative", "Request to join a cooperative on MemberFund."),
  component: JoinPage,
});

function JoinPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const auth = useOptionalSession();
  const preview = usePublic<InvitationPreview>(`/public/invitations/${encodeURIComponent(token)}`);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const [sent, setSent] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const signedIn = auth.status === "authenticated";
  const path = `/join/${token}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (name: string) => String(data.get(name) ?? "").trim() || undefined;
    const body = signedIn
      ? { phone: get("phone"), nationalId: get("nationalId"), message: get("message") }
      : {
          fullName: get("fullName"),
          email: get("email"),
          phone: get("phone"),
          nationalId: get("nationalId"),
          password: String(data.get("password") ?? ""),
          message: get("message"),
        };
    if (!signedIn) {
      if (!body.fullName || !body.phone) return setFailure("Enter your name and phone number.");
      if (!isEmail(body.email ?? "")) return setFailure("Enter a valid email address.");
      if ((body.password ?? "").length < 8)
        return setFailure("Password must be at least 8 characters.");
    }
    setPending(true);
    setFailure("");
    try {
      const result = await api.post<{ session?: SessionPayload }>(
        `/join/${encodeURIComponent(token)}`,
        body,
        {
          auth: signedIn,
        },
      );
      if (result.session) applySession(result.session);
      setSent(true);
    } catch (error) {
      setNeedsSignIn(error instanceof ApiError && error.code === "ACCOUNT_EXISTS");
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  if (preview.isError)
    return (
      <AuthLayout title="This invite link can't be used" subtitle={errorMessage(preview.error)}>
        <Link to="/" className={primaryButton}>
          Back to home
        </Link>
      </AuthLayout>
    );
  if (!preview.data)
    return (
      <AuthLayout title="Checking your invitation…">
        <Loading />
      </AuthLayout>
    );

  const coop = preview.data.cooperative;
  if (sent)
    return (
      <AuthLayout
        title="Request sent"
        subtitle={`${coop.name} will review your request. We'll email you the outcome.`}
      >
        <div className="mx-auto mb-6 size-16 rounded-full bg-success/15 text-success grid place-items-center">
          <Check className="size-7" />
        </div>
        <button
          className={primaryButton}
          onClick={() => void navigate({ to: "/select-cooperative" })}
        >
          See my requests <ArrowRight className="size-4" />
        </button>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title={`Join ${coop.name}`}
      subtitle={coop.description ?? "Send a request and the cooperative will review it."}
    >
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-border p-4 text-sm text-muted-foreground">
        {coop.logoUrl && (
          <img src={coop.logoUrl} alt="" className="size-12 rounded-xl object-cover" />
        )}
        <span className="font-semibold text-foreground">{label(coop.type)}</span>
        {coop.location && (
          <span className="flex items-center gap-1">
            <MapPin className="size-4" />
            {coop.location}
          </span>
        )}
        <span className="flex items-center gap-1">
          <Users className="size-4" />
          {coop.memberCount} members
        </span>
      </div>
      <form onSubmit={submit} method="post" className="space-y-4" noValidate>
        <FormError message={failure} />
        {needsSignIn && (
          <Link
            to="/login"
            search={{ redirect: path }}
            className="block text-sm font-semibold text-success hover:underline"
          >
            Sign in, then come back to this link
          </Link>
        )}
        {auth.status === "authenticated" ? (
          <p className="text-sm">
            Requesting as <strong>{auth.session.user.fullName}</strong> ({auth.session.user.email}).
          </p>
        ) : (
          <>
            <AuthField label="Full name" name="fullName" autoComplete="name" />
            <AuthField label="Email" name="email" type="email" autoComplete="email" />
            <AuthField
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
          </>
        )}
        <AuthField
          label={signedIn ? "Phone (optional)" : "Phone"}
          name="phone"
          autoComplete="tel"
        />
        <AuthField label="National ID (optional)" name="nationalId" />
        <AuthField label="Message (optional)" name="message" maxLength={500} />
        <button
          type="submit"
          disabled={pending || auth.status === "loading"}
          className={primaryButton}
        >
          {pending ? "Sending…" : "Request to join"} <ArrowRight className="size-4" />
        </button>
        {!signedIn && (
          <p className="text-sm text-center text-muted-foreground">
            Already have an account?{" "}
            <Link
              to="/login"
              search={{ redirect: path }}
              className="text-success font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
