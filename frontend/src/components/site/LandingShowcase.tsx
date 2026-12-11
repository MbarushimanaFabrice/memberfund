import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Gift,
  Landmark,
  PieChart,
  Users,
  Wallet,
} from "lucide-react";
import heroLarge from "@/assets/hero-advisors.jpg";
import heroSmall from "@/assets/hero-advisors-small.jpg";

const ease = [0.22, 1, 0.36, 1] as const;

const modules = [
  { icon: Wallet, label: "Savings" },
  { icon: Landmark, label: "Loans" },
  { icon: PieChart, label: "Shares" },
  { icon: Gift, label: "Dividends" },
  { icon: BarChart3, label: "Reports" },
];

/* ---------- HERO ---------- */
export function Hero() {
  return (
    <section className="p-2 sm:p-3">
      <div className="relative isolate flex min-h-[max(640px,calc(100svh-1.5rem))] flex-col justify-end overflow-hidden rounded-2xl bg-ink text-white lg:max-h-[920px] lg:justify-between">
        <img
          src={heroLarge}
          srcSet={`${heroSmall} 1100w, ${heroLarge} 2400w`}
          sizes="(max-width: 640px) 300vw, 100vw"
          alt="A cooperative officer talking with a member over savings documents"
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover object-[50%_20%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/70 to-ink/20 lg:bg-gradient-to-r lg:from-ink lg:via-ink/45 lg:via-40% lg:to-transparent lg:to-70%" />
        <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-ink/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-ink/90 to-transparent" />

        <div className="hidden lg:block lg:h-24" />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease }}
          className="mx-auto w-full max-w-7xl px-5 pt-32 sm:px-8 lg:pt-0"
        >
          <h1 className="max-w-lg text-4xl font-medium leading-[1.1] text-balance sm:text-5xl lg:text-[3.75rem]">
            Transparent &amp; secure cooperative finance
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/80">
            Savings, loans, shares and dividends in one place, built for African cooperatives. Every
            member can see where their money is.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="group inline-flex items-center gap-3 rounded-md bg-leaf px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:brightness-110"
            >
              Get started
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#about"
              className="inline-flex items-center rounded-md border border-white/50 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              Learn more
            </a>
          </div>
        </motion.div>

        <ul className="mx-auto mt-12 flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pb-8 sm:px-8 lg:pb-10">
          {modules.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2 text-base font-semibold sm:text-xl">
              <Icon className="size-5 sm:size-6" /> {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function SectionHeading({
  children,
  center = false,
}: {
  children: ReactNode;
  center?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <span className={`block h-0.5 w-12 bg-leaf ${center ? "mx-auto" : ""}`} />
      <h2 className="mt-5 text-3xl font-medium leading-tight text-balance sm:text-[2.6rem]">
        {children}
      </h2>
    </div>
  );
}

/* ---------- BENTO ---------- */
function Tile({ className, children }: { className: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease }}
      className={`relative isolate overflow-hidden rounded-xl ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function Showcase() {
  return (
    <section id="about" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading>We are the next generation cooperative experience</SectionHeading>
          <p className="max-w-sm text-muted-foreground">
            MemberFund grew out of the spreadsheets, paper ledgers and lost dividends cooperatives
            deal with. It keeps one clear record that everyone can trust.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="grid content-start gap-4 md:grid-cols-2">
            <Tile className="min-h-80 text-white md:col-span-2">
              <img
                src="https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=1400&auto=format&fit=crop&q=80"
                alt="A team working together around a table"
                loading="lazy"
                className="absolute inset-0 -z-20 size-full object-cover"
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-3 p-6 sm:flex-row sm:items-end">
                <h3 className="max-w-52 text-2xl font-medium leading-tight">
                  A workspace for every role
                </h3>
                <p className="max-w-xs text-sm text-white/80">
                  Admins, secretaries and members each see exactly what their job needs.
                </p>
              </div>
            </Tile>

            <Tile className="flex min-h-72 flex-col justify-between bg-ink p-6 text-white">
              <div className="relative flex items-center justify-between pt-6" aria-hidden="true">
                <span className="absolute inset-x-[-1.5rem] top-[calc(50%+0.75rem)] h-px bg-white/30" />
                {[Wallet, Landmark, PieChart, Users].map((Icon, i) => (
                  <span
                    key={i}
                    className={`relative grid size-12 place-items-center rounded-full bg-white text-ink ring-4 ring-ink ${
                      ["-translate-y-3", "translate-y-4", "translate-y-1", "-translate-y-5"][i]
                    }`}
                  >
                    <Icon className="size-5" />
                  </span>
                ))}
              </div>
              <h3 className="max-w-52 text-2xl font-medium leading-tight">
                Savings, loans and shares together
              </h3>
            </Tile>

            <Tile className="flex min-h-72 flex-col justify-between bg-sand p-6">
              <h3 className="max-w-40 text-2xl font-medium leading-tight">
                Earnings &amp; dividend reports
              </h3>
              <svg
                viewBox="0 0 240 90"
                className="-mx-6 w-[calc(100%+3rem)] max-w-none"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1="45"
                  x2="240"
                  y2="45"
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  opacity="0.25"
                />
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  points="0,20 22,20 44,45"
                />
                <polyline
                  fill="none"
                  stroke="var(--leaf)"
                  strokeWidth="1.5"
                  points="44,45 62,62 78,56 100,78 122,60 140,70 158,70 188,45"
                />
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  points="188,45 212,24 240,24"
                />
              </svg>
              <p className="text-sm text-muted-foreground">Export any report to PDF or Excel.</p>
            </Tile>
          </div>

          <div className="flex flex-col gap-4">
            <Tile className="flex flex-1 flex-col bg-ink px-6 pt-6 text-white">
              <h3 className="max-w-52 text-2xl font-medium leading-tight">
                Works on mobile and desktop
              </h3>
              <PhoneMockup />
            </Tile>

            <Tile className="bg-leaf text-white">
              <Link
                to="/register"
                className="group flex h-full min-h-40 flex-col justify-between p-6"
              >
                <span className="grid size-9 place-items-center self-end rounded-full bg-white text-ink transition group-hover:translate-x-1">
                  <ArrowRight className="size-4" />
                </span>
                <span className="max-w-52 text-2xl font-medium leading-tight">
                  Register your cooperative today!
                </span>
              </Link>
            </Tile>
          </div>
        </div>
      </div>
    </section>
  );
}

function PhoneMockup() {
  return (
    <div
      className="mx-auto mt-8 h-[22rem] w-full max-w-64 overflow-hidden rounded-t-[2.25rem] lg:h-auto lg:flex-1 border-x-[6px] border-t-[6px] border-white/90 bg-white px-4 pt-4 text-ink"
      aria-hidden="true"
    >
      <span className="mx-auto block h-4 w-20 rounded-full bg-ink/10" />
      <p className="mt-6 text-[11px] text-muted-foreground">Savings balance (sample)</p>
      <p className="mt-1 text-2xl font-semibold">RWF 1,034,338</p>
      <span className="mt-3 inline-block rounded-full bg-leaf px-3 py-1 text-[10px] font-semibold text-white">
        Deposit recorded
      </span>
      <svg viewBox="0 0 200 100" className="mt-5 w-full">
        <path
          d="M0 70 L20 62 L35 74 L55 48 L70 58 L90 30 L105 50 L125 42 L140 55 L160 22 L180 34 L200 14 L200 100 L0 100 Z"
          fill="var(--leaf)"
          opacity="0.12"
        />
        <path
          d="M0 70 L20 62 L35 74 L55 48 L70 58 L90 30 L105 50 L125 42 L140 55 L160 22 L180 34 L200 14"
          fill="none"
          stroke="var(--leaf)"
          strokeWidth="2"
        />
      </svg>
      <ul className="mt-4 space-y-3 pb-6 text-[11px]">
        {[
          ["Monthly saving", "+ 25,000"],
          ["Loan repayment", "- 26,655"],
        ].map(([label, amount]) => (
          <li key={label} className="flex justify-between border-t border-ink/10 pt-3">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-semibold">{amount}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- WHY CHOOSE ---------- */
const reasons = [
  {
    title: "Every action is on record",
    text: "Sign-ins and changes are logged with the time and device, and the log cannot be edited.",
    image: "https://res.cloudinary.com/disrdp2si/image/upload/v1780841264/About_Section_qrujal.png",
  },
  {
    title: "Members stay informed",
    text: "Deposits, loan decisions and repayments are confirmed by email.",
    image:
      "https://res.cloudinary.com/disrdp2si/image/upload/v1780841265/Services_Section_Photo_kbh7yd.png",
  },
  {
    title: "You decide who can do what",
    text: "Role permissions control who records, who approves and who only views.",
    image: heroLarge,
  },
];

export function WhyChoose() {
  const [index, setIndex] = useState(0);
  const reason = reasons[index];
  const move = (step: number) => setIndex((v) => (v + step + reasons.length) % reasons.length);
  const arrow =
    "grid size-11 place-items-center rounded-full bg-white/80 text-ink backdrop-blur transition hover:bg-white";

  return (
    <section className="pb-24">
      <div className="px-4">
        <SectionHeading center>Why you should choose MemberFund</SectionHeading>
      </div>
      <div className="mt-12 px-2 sm:px-3">
        <div
          className="relative isolate h-[34rem] overflow-hidden rounded-2xl bg-ink text-white lg:h-[40rem]"
          role="group"
          aria-roledescription="carousel"
          aria-label="Reasons to choose MemberFund"
        >
          <AnimatePresence initial={false}>
            <motion.img
              key={reason.image}
              src={reason.image}
              alt=""
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 -z-20 size-full object-cover object-[50%_25%]"
            />
          </AnimatePresence>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/95 via-ink/20 to-ink/30" />

          <p className="absolute right-6 top-4 text-5xl font-light sm:right-12 sm:top-8 sm:text-6xl">
            {String(index + 1).padStart(2, "0")}
          </p>

          <div className="absolute inset-y-0 left-4 flex items-center sm:left-8">
            <button
              type="button"
              aria-label="Previous reason"
              onClick={() => move(-1)}
              className={arrow}
            >
              <ArrowLeft className="size-4" />
            </button>
          </div>
          <div className="absolute inset-y-0 right-4 flex items-center sm:right-8">
            <button
              type="button"
              aria-label="Next reason"
              onClick={() => move(1)}
              className={arrow}
            >
              <ArrowRight className="size-4" />
            </button>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-12" aria-live="polite">
            <h3 className="text-2xl font-medium sm:text-3xl">{reason.title}</h3>
            <p className="mt-3 max-w-md text-white/80">{reason.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
