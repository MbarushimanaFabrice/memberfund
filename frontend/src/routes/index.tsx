import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { motion, useInView } from "framer-motion";
import { useRef, useState, useEffect } from "react";
import {
  ArrowRight,
  Star,
  ShieldCheck,
  Wallet,
  Landmark,
  PieChart,
  Users,
  Smartphone,
  BarChart3,
  Bell,
  History,
  MessageSquare,
  Palette,
  FileDown,
  Check,
  Plus,
  ArrowUpRight,
  Quote,
} from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { Hero, SectionHeading, Showcase, WhyChoose } from "@/components/site/LandingShowcase";
import { LoanCalculator } from "@/components/site/LoanCalculator";
import { features, testimonials, faqs, howItWorks } from "@/lib/seed";
import { api, errorMessage } from "@/lib/api/client";
import { usePublic } from "@/lib/api/hooks";
import type { Plan, PublicStats } from "@/lib/api/types";
import { planCard, statCards, type StatCardValue } from "@/lib/public";
import { useCountUp } from "@/hooks/useCountUp";
import { useScrollReveal } from "@/hooks/useScrollReveal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MemberFund — Cooperative Savings, Loans & Shares Platform" },
      {
        name: "description",
        content:
          "Modern savings & loan management platform built for African cooperatives — transparent, secure, and simple.",
      },
      { property: "og:title", content: "MemberFund — Cooperative Savings Platform" },
      {
        property: "og:description",
        content: "Manage savings, loans, shares and dividends for your cooperative in one place.",
      },
      { property: "og:type", content: "website" },
      {
        property: "og:image",
        content:
          "https://res.cloudinary.com/disrdp2si/image/upload/v1780841263/Hero_Section_Background_jbwrbk.png",
      },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:image",
        content:
          "https://res.cloudinary.com/disrdp2si/image/upload/v1780841263/Hero_Section_Background_jbwrbk.png",
      },
    ],
  }),
  component: Landing,
});

const iconMap: Record<string, any> = {
  Wallet,
  Landmark,
  PieChart,
  Users,
  Smartphone,
  BarChart3,
  Bell,
  ShieldCheck,
  History,
  MessageSquare,
  Palette,
  FileDown,
};

function Landing() {
  useScrollReveal(".landing main > section:not(:first-child) > div");

  return (
    <div className="landing bg-background text-foreground overflow-x-hidden">
      <Navbar />
      <main>
        <Hero />
        <Showcase />
        <WhyChoose />
        <StatsBar />
        <Features />
        <HowItWorks />
        <LoanCalculator />
        <Testimonials />
        <Pricing />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}

/* ---------- STATS ---------- */
function StatsBar() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const live = usePublic<PublicStats>("/public/stats");
  const stats = statCards(live.data);
  return (
    <section ref={ref} className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-primary-foreground/10">
        {stats.map((s, i) => (
          <StatItem
            key={s.label}
            s={s}
            inView={inView && live.data !== undefined}
            first={i === 0}
          />
        ))}
      </div>
    </section>
  );
}

function StatItem({ s, inView, first }: { s: StatCardValue; inView: boolean; first: boolean }) {
  const value = useCountUp(s.value, 1600, inView);
  return (
    <div className={`px-4 ${first ? "" : "lg:pl-10"} py-4 lg:py-2`}>
      <p className="font-mono text-3xl lg:text-4xl font-bold">
        {s.prefix}
        {value.toLocaleString()}
        {s.suffix}
      </p>
      <p className="text-sm text-primary-foreground/60 mt-1">{s.label}</p>
    </div>
  );
}

/* ---------- FEATURES ---------- */
function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading center>One platform, every cooperative workflow</SectionHeading>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => {
            const Icon = iconMap[f.icon] ?? Wallet;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (i % 4) * 0.06, duration: 0.5 }}
                className="rounded-xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:shadow-card"
              >
                <Icon className="size-6 text-success" />
                <h3 className="mt-5 font-medium">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- HOW IT WORKS ---------- */
function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 py-24 bg-sand">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold tracking-widest uppercase text-success">
            How it works
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-balance">
            From sign-up to dividend in three steps
          </h2>
        </div>

        <div className="mt-16 grid md:grid-cols-3 gap-8 relative">
          <div className="hidden md:block absolute top-7 left-[16%] right-[16%] border-t-2 border-dashed border-border" />
          {howItWorks.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.5 }}
              className="relative bg-card rounded-2xl border border-border p-6 text-center"
            >
              <div className="mx-auto size-14 rounded-full bg-success text-success-foreground grid place-items-center font-display font-bold text-xl shadow-glow relative">
                {s.n}
              </div>
              <h3 className="mt-5 font-display font-bold text-xl">{s.title}</h3>
              <p className="mt-2 text-muted-foreground">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- TESTIMONIALS ---------- */
function Testimonials() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % testimonials.length), 5000);
    return () => clearInterval(t);
  }, []);
  const t = testimonials[i];

  return (
    <section className="py-24 bg-ink text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1fr_1.3fr] gap-12 items-center">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-success">
            Trusted across Africa
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-balance">
            Cooperative leaders, in their own words.
          </h2>
          <p className="mt-5 text-primary-foreground/70 max-w-md">
            From 30-member savings clubs to 200-member SACCOs — leaders rely on MemberFund to keep
            books clean and members happy.
          </p>
          <div className="mt-8 flex items-center gap-2">
            {testimonials.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setI(idx)}
                aria-label={`Show testimonial ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${idx === i ? "w-10 bg-success" : "w-5 bg-primary-foreground/20"}`}
              />
            ))}
          </div>
        </div>

        <motion.div
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="rounded-3xl bg-primary-foreground/5 border border-primary-foreground/10 p-8 lg:p-10 backdrop-blur-sm"
        >
          <Quote className="size-10 text-success" />
          <p className="mt-5 text-xl lg:text-2xl leading-relaxed">"{t.quote}"</p>
          <div className="mt-8 flex items-center gap-4">
            <img
              src={t.avatar}
              alt={t.name}
              className="size-14 rounded-full object-cover border-2 border-success"
            />
            <div>
              <p className="font-semibold">{t.name}</p>
              <p className="text-sm text-primary-foreground/60">{t.role}</p>
            </div>
            <div className="ml-auto flex text-warning">
              {Array.from({ length: 5 }).map((_, j) => (
                <Star key={j} className="size-4 fill-current" />
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- PRICING ---------- */
function Pricing() {
  const plans = usePublic<Plan[]>("/public/plans");
  const pricing = (plans.data ?? []).map(planCard);
  return (
    <section id="pricing" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold tracking-widest uppercase text-success">Pricing</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-balance">
            Simple plans that scale with your cooperative
          </h2>
        </div>

        {plans.isError && (
          <p role="alert" className="mt-10 text-center text-sm text-muted-foreground">
            Pricing can't be loaded right now. Please try again later.
          </p>
        )}
        {plans.isLoading && (
          <p className="mt-10 text-center text-sm text-muted-foreground">Loading plans…</p>
        )}

        <div className="mt-14 grid md:grid-cols-3 gap-6 lg:gap-8">
          {pricing.map((p) => {
            const price = p.price;
            return (
              <div
                key={p.name}
                className={`relative rounded-3xl p-8 border transition ${
                  p.highlight
                    ? "bg-navy text-primary-foreground border-navy shadow-card scale-[1.02]"
                    : "bg-card border-border hover:border-success/40"
                }`}
              >
                {p.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-success text-success-foreground text-xs font-semibold">
                    Most popular
                  </span>
                )}
                <h3 className="font-display font-bold text-xl">{p.name}</h3>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-mono font-bold text-4xl">
                    {price === 0 ? "Free" : `${price.toLocaleString()}`}
                  </span>
                  {price !== 0 && (
                    <span
                      className={
                        p.highlight ? "text-primary-foreground/60" : "text-muted-foreground"
                      }
                    >
                      RWF{p.period}
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1 text-sm ${p.highlight ? "text-primary-foreground/60" : "text-muted-foreground"}`}
                >
                  {p.price === 0 ? p.period : "Billed monthly"}
                </p>

                <Link
                  to="/register"
                  className={`mt-6 block text-center py-3 rounded-full font-semibold transition ${
                    p.highlight
                      ? "bg-success text-success-foreground hover:opacity-90"
                      : "bg-foreground text-background hover:opacity-90"
                  }`}
                >
                  {p.cta}
                </Link>

                <ul className="mt-7 space-y-3 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className={`size-4 mt-0.5 shrink-0 ${p.highlight ? "text-success" : "text-success"}`}
                      />
                      <span
                        className={
                          p.highlight ? "text-primary-foreground/80" : "text-muted-foreground"
                        }
                      >
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="py-24 bg-surface">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest uppercase text-success">FAQ</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-balance">Questions, answered.</h2>
        </div>

        <div className="mt-12 space-y-3">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={i} className="rounded-2xl bg-card border border-border overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left font-semibold hover:bg-muted/40 transition"
                >
                  <span>{f.q}</span>
                  <Plus
                    className={`size-5 shrink-0 transition-transform ${isOpen ? "rotate-45 text-success" : "text-muted-foreground"}`}
                  />
                </button>
                <motion.div
                  initial={false}
                  animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <p className="px-5 pb-5 text-muted-foreground">{f.a}</p>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- CTA / CONTACT ---------- */
function CTA() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [failure, setFailure] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    if (!get("name") || !get("email") || !get("message"))
      return setFailure("Please add your name, email and a message.");
    setState("sending");
    setFailure("");
    try {
      await api.post(
        "/public/contact",
        {
          name: get("name"),
          email: get("email"),
          cooperativeName: get("cooperativeName") || undefined,
          message: get("message"),
        },
        { auth: false },
      );
      form.reset();
      setState("sent");
    } catch (error) {
      setFailure(errorMessage(error));
      setState("idle");
    }
  }

  return (
    <section id="contact" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-stretch">
        <div className="rounded-3xl bg-card border border-border p-8 lg:p-10">
          <p className="text-xs font-semibold tracking-widest uppercase text-success">Contact</p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-balance">
            Ready to begin your MemberFund journey?
          </h2>
          <form className="mt-8 space-y-4" method="post" onSubmit={submit} noValidate>
            <Field name="name" label="Your name" placeholder="Jean-Bosco Habimana" />
            <Field name="email" label="Your email" type="email" placeholder="you@coop.rw" />
            <Field name="cooperativeName" label="Cooperative name" placeholder="Umurimo SACCO" />
            <div>
              <label className="block text-sm font-medium mb-1.5">Message</label>
              <textarea
                name="message"
                aria-label="Message"
                rows={4}
                maxLength={2000}
                className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:outline-none focus:border-success focus:ring-4 focus:ring-success/15 transition"
                placeholder="Tell us about your cooperative…"
              />
            </div>
            {failure && (
              <p role="alert" className="text-sm text-destructive">
                {failure}
              </p>
            )}
            {state === "sent" && (
              <p role="status" className="text-sm text-success">
                Thank you. Your message was sent.
              </p>
            )}
            <button
              type="submit"
              disabled={state === "sending"}
              className="w-full py-3.5 rounded-full bg-navy text-primary-foreground font-semibold hover:opacity-90 transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {state === "sending" ? "Sending…" : "Submit message"}{" "}
              <ArrowUpRight className="size-4" />
            </button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">
            Or reach us at{" "}
            <a href="mailto:hello@memberfund.rw" className="font-semibold text-foreground">
              hello@memberfund.rw
            </a>{" "}
            ·{" "}
            <a href="tel:+250788555012" className="font-semibold text-foreground">
              +250 788 555 012
            </a>
          </p>
        </div>

        <div className="relative rounded-3xl overflow-hidden min-h-[400px]">
          <img
            src="https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=900&auto=format&fit=crop&q=80"
            alt="Cooperative members meeting"
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-8 text-primary-foreground">
            <div className="rounded-2xl bg-card/95 backdrop-blur p-5 text-foreground max-w-xs">
              <p className="text-sm leading-relaxed">
                "MemberFund is the back-office our cooperative always needed."
              </p>
              <p className="mt-3 text-xs font-semibold">Monique Iradukunda · Chair, Cooperative</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({
  name,
  label,
  type = "text",
  placeholder,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">{label}</label>
      <input
        name={name}
        aria-label={label}
        type={type}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:outline-none focus:border-success focus:ring-4 focus:ring-success/15 transition"
      />
    </div>
  );
}
