import { useId, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/lib/api/client";
import { useRefresh } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

export const selectClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground";

export function TextField({
  label,
  className,
  ...props
}: ComponentProps<typeof Input> & { label: string }) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} className="mt-1" {...props} />
    </div>
  );
}

export function SelectField({
  label,
  className,
  children,
  ...props
}: ComponentProps<"select"> & { label: string }) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} className={cn(selectClass, "mt-1 w-full")} {...props}>
        {children}
      </select>
    </div>
  );
}

export function CheckField({ label, ...props }: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 rounded" {...props} /> {label}
    </label>
  );
}

/** The value of a form field, or `undefined` when it was left empty. */
export const field = (data: FormData, name: string) => {
  const value = String(data.get(name) ?? "").trim();
  return value === "" ? undefined : value;
};

type DialogProps = {
  title: string;
  description?: ReactNode;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  submitLabel?: string;
  destructive?: boolean;
  success?: string;
  onSubmit: (data: FormData) => Promise<unknown>;
  children?: ReactNode;
};

/** A dialog around one form: disables itself while saving and shows the server's reason on failure. */
export function FormDialog(props: DialogProps) {
  const [inner, setInner] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const open = props.open ?? inner;

  function change(next: boolean) {
    if (pending) return;
    setError("");
    setInner(next);
    props.onOpenChange?.(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      await props.onSubmit(data);
      const { toast } = await import("sonner");
      if (props.success) toast.success(props.success);
      setInner(false);
      props.onOpenChange?.(false);
      void refresh();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      {props.trigger && <DialogTrigger asChild>{props.trigger}</DialogTrigger>}
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription className={props.description ? undefined : "sr-only"}>
            {props.description ?? props.title}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          {props.children}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="submit"
              variant={props.destructive ? "destructive" : "default"}
              disabled={pending}
            >
              {pending ? "Please wait…" : (props.submitLabel ?? "Save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
