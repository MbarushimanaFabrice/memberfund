import type { ReactNode } from "react";
export function PageHeader({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return <div className="flex flex-wrap justify-between items-center gap-4"><div className="min-w-0"><h1 className="text-display font-semibold tracking-display text-foreground">{title}</h1>{description && <p className="text-sm text-muted-foreground mt-1.5">{description}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div>;
}
