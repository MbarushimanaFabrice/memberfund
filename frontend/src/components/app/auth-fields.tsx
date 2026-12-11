import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const input =
  "w-full px-4 py-3 rounded-xl border bg-background focus:outline-none focus:ring-4 focus:ring-success/15 transition";

export const primaryButton =
  "w-full py-3.5 rounded-full bg-success text-success-foreground font-semibold hover:opacity-90 transition flex items-center justify-center gap-2 shadow-glow disabled:opacity-60 disabled:cursor-not-allowed";

/** The rounded input used on the sign-in style pages, with its own error line. */
export function AuthField({
  label,
  error,
  type = "text",
  aside,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string; aside?: ReactNode }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const password = type === "password";
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={password && visible ? "text" : type}
          aria-invalid={error ? true : undefined}
          className={cn(
            input,
            password && "pr-11",
            error ? "border-destructive animate-shake" : "border-border focus:border-success",
          )}
          {...props}
        />
        {password && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-destructive/10 text-destructive text-sm px-4 py-3">
      {message}
    </p>
  );
}

export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);
