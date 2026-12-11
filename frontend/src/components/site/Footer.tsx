import { Link } from "@tanstack/react-router";
import { Twitter, Linkedin, Facebook, Mail, Phone, MapPin } from "lucide-react";
import logo from "@/assets/memberfund-horizontal-color.png";

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-navy text-primary-foreground">
      <img
        src={logo}
        alt=""
        width={1800}
        height={512}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 mx-auto w-full max-w-5xl select-none opacity-[0.07] brightness-0 invert"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] gap-12">
          <div className="min-w-0">
            <Link to="/" aria-label="MemberFund home" className="inline-block">
              <img src={logo} alt="MemberFund" width={1800} height={512} className="w-52 h-auto brightness-0 invert" />
            </Link>
            <p className="mt-4 text-sm text-primary-foreground/70 max-w-sm">
              Empowering cooperatives, SACCOs and savings clubs with modern, transparent financial tools.
            </p>
            <Link
              to="/register"
              className="mt-6 inline-block px-6 py-3 rounded-full bg-success text-success-foreground text-sm font-semibold hover:opacity-90 transition"
            >
              Book a demo
            </Link>
            <form className="mt-6 flex items-center gap-2 max-w-sm">
              <input
                type="email"
                placeholder="Enter your email"
                className="min-w-0 flex-1 px-4 py-3 rounded-full bg-primary-foreground/10 border border-primary-foreground/15 text-sm text-primary-foreground placeholder:text-primary-foreground/50 focus:outline-none focus:border-success"
              />
              <button
                type="button"
                className="px-5 py-3 rounded-full bg-primary-foreground text-navy text-sm font-semibold hover:opacity-90 transition"
              >
                Subscribe
              </button>
            </form>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-4">Product</h4>
            <ul className="space-y-3 text-sm text-primary-foreground/70">
              <li><a href="/#features" className="hover:text-success">Features</a></li>
              <li><a href="/#pricing" className="hover:text-success">Pricing</a></li>
              <li><a href="/#how" className="hover:text-success">How it works</a></li>
              <li><a href="/#faq" className="hover:text-success">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-4">Company</h4>
            <ul className="space-y-3 text-sm text-primary-foreground/70">
              <li><a href="/#about" className="hover:text-success">About</a></li>
              <li><a href="#" className="hover:text-success">Privacy policy</a></li>
              <li><a href="#" className="hover:text-success">Terms of service</a></li>
              <li><a href="#" className="hover:text-success">Contact support</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-4">Get in touch</h4>
            <ul className="space-y-3 text-sm text-primary-foreground/70">
              <li className="flex items-center gap-2"><Phone className="size-4 text-success" /> +250 788 555 012</li>
              <li className="flex items-center gap-2"><Mail className="size-4 text-success" /> hello@memberfund.rw</li>
              <li className="flex items-start gap-2"><MapPin className="size-4 text-success mt-0.5" /> KG 9 Ave, Kigali, Rwanda</li>
            </ul>
            <div className="flex items-center gap-3 mt-5">
              {[Twitter, Linkedin, Facebook].map((Icon, i) => (
                <a key={i} href="#" className="size-9 grid place-items-center rounded-full bg-primary-foreground/10 hover:bg-success transition">
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row justify-between gap-4 text-xs text-primary-foreground/60">
          <span>© {new Date().getFullYear()} MemberFund. All rights reserved.</span>
          <span>Built for African cooperatives, with care.</span>
        </div>
      </div>
    </footer>
  );
}
