import { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Quote, Star } from "lucide-react";
import logo from "@/assets/memberfund-horizontal-color.png";

export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.1fr_1fr] bg-background">
      {/* Decorative side */}
      <div className="hidden lg:flex relative bg-navy text-primary-foreground p-12 flex-col justify-between overflow-hidden">
        <div className="absolute -top-32 -left-32 size-[500px] rounded-full bg-success/20 blur-3xl" />
        <div className="absolute inset-0 dot-grid opacity-10" />
        <Link to="/" aria-label="MemberFund home" className="relative self-start">
          <img
            src={logo}
            alt="MemberFund"
            width={1800}
            height={512}
            className="h-auto w-44 brightness-0 invert"
          />
        </Link>

        <div className="relative max-w-md">
          <Quote className="size-10 text-success" />
          <p className="mt-5 text-2xl leading-relaxed">
            MemberFund gave our 142-member SACCO the transparency we'd been promising for years.
            Members finally trust the numbers.
          </p>
          <div className="mt-7 flex items-center gap-4">
            <img
              src="https://i.pravatar.cc/80?img=12"
              alt=""
              className="size-12 rounded-full border-2 border-success"
            />
            <div>
              <p className="font-semibold">Jean-Bosco Habimana</p>
              <p className="text-sm text-primary-foreground/60">Chairperson · Umurimo SACCO</p>
            </div>
            <div className="ml-2 flex text-warning">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-3.5 fill-current" />
              ))}
            </div>
          </div>
        </div>

        <p className="relative text-xs text-primary-foreground/50">
          © {new Date().getFullYear()} MemberFund · Built for African cooperatives.
        </p>
      </div>

      {/* Form side */}
      <div className="flex flex-col p-6 sm:p-10 lg:p-16">
        <div className="m-auto w-full max-w-md">
          <Link to="/" aria-label="MemberFund home" className="mx-auto mb-10 block w-fit">
            <img
              src={logo}
              alt="MemberFund"
              width={1800}
              height={512}
              className="h-auto w-56 dark:brightness-0 dark:invert"
            />
          </Link>
          <h1 className="text-3xl font-bold">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
