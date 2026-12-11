import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import logo from "@/assets/memberfund-horizontal-color.png";

const links = [
  { label: "About", href: "/#about" },
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how" },
  { label: "Loan calculator", href: "/#loan-calculator" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Contact", href: "/#contact" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Over the hero photo the bar is clear with white text; it turns solid once you scroll.
  const solid = scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        solid
          ? "bg-background/95 text-foreground shadow-soft backdrop-blur-md"
          : "text-white sm:pt-4"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" aria-label="MemberFund home" className="shrink-0">
          <img
            src={logo}
            alt="MemberFund"
            width={1800}
            height={512}
            className={`h-auto w-36 xl:w-40 ${solid ? "" : "brightness-0 invert"}`}
          />
        </Link>

        <nav className="hidden items-center gap-5 text-xs font-medium uppercase tracking-wide lg:flex xl:gap-8">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="opacity-80 transition-opacity hover:opacity-100"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide transition hover:bg-current/10"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="rounded-md bg-leaf px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-white transition hover:brightness-110"
          >
            Get started
          </Link>
        </div>

        <button
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden size-10 grid place-items-center rounded-lg hover:bg-current/10"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="lg:hidden bg-background border-t border-border"
          >
            <div className="px-6 py-6 flex flex-col gap-4">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="text-base font-medium"
                >
                  {l.label}
                </a>
              ))}
              <div className="h-px bg-border my-2" />
              <Link to="/login" className="text-base font-medium">
                Sign in
              </Link>
              <Link
                to="/register"
                className="text-center py-3 rounded-full bg-success text-success-foreground font-semibold"
              >
                Get started
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
