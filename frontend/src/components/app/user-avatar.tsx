import { useState } from "react";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A member's picture, or their initials when there isn't one. */
export function UserAvatar({
  name,
  src,
  className,
}: {
  name: string;
  src: string | null | undefined;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  if (src && broken !== src)
    return (
      <img
        src={src}
        alt=""
        onError={() => setBroken(src)}
        className={cn("size-9 shrink-0 rounded-full object-cover", className)}
      />
    );
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-9 shrink-0 rounded-full grid place-items-center bg-secondary text-primary text-xs font-semibold",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
