# # Cooperative Savings Management System — Full UI Generation Prompt




> **Tech Stack:**...

# Cooperative Savings Management System — Full UI Generation Prompt




> **Tech Stack:** React + Tailwind CSS + Framer Motion  

> **Type:** Multi-tenant SaaS Platform (Cooperatives)  

> **Data:** Seed data included, API-integration-ready  

> **Design Reference Images:** Attached alongside this prompt (see Image 1 for landing page structure, Image 2 for admin/accountant dashboard structure, Image 3 for member dashboard/mobile-first structure)




---




## DESIGN PHILOSOPHY & VISUAL DIRECTION




Before generating any code, internalize these design references:




- **Image 1 (Landing Page):** Clean, trustworthy, light background with a strong hero section containing a headline, subtext, and a prominent CTA button. Sections flow vertically with clear separation — About, Services/Features, Team, Testimonials, Blog/Articles, Contact, Footer. Use generous white space, real photography placeholders, and subtle card-based layouts.

- **Image 2 (Admin/Accountant Dashboard):** Clean white/light-gray workspace. Left sidebar with grouped navigation items, top bar with user greeting and notification icons, large stat cards at top, a main content area with charts (donut/pie + list), smart insight panels, quick action buttons, and a recent-transactions table. Typography is crisp and modern. Green is the primary accent color.

- **Image 3 (Member Dashboard — Mobile-First):** Dark/near-black card panels with white text for key financial figures, clean minimal layout. Features stake/unstake style panels repurposed as savings/loan panels. Shows current balance prominently, transaction history in tabular form, and action buttons. Design is clean, card-heavy, works at 375px–768px width with a collapsible sidebar.




**Color Palette:**

- Primary: Deep Navy `#0A1628` / Slate Blue `#1E3A5F`

- Accent Green: `#22C55E` (active states, CTAs, positive values)

- Surface: `#F8FAFC` (light), `#111827` (dark panels)

- Text: `#0F172A` (headings), `#64748B` (muted)

- Red: `#EF4444` (negative values, warnings)

- Gold: `#F59E0B` (premium tier highlights)




**Typography:**

- Display/Headings: `Sora` (Google Fonts) — bold, geometric, trustworthy

- Body: `DM Sans` — readable, modern, professional

- Numbers/Mono data: `JetBrains Mono` — for financial figures




**Animations (Framer Motion):**

- Landing page: Hero entrance with staggered fade-in-up (headline → subtext → CTA → stats)

- Feature cards: Horizontal marquee/scroll (right-to-left, infinite loop, mouse-pause)

- Stats counter: Count-up animation when cards scroll into view (useInView)

- Testimonials: Auto-sliding carousel with smooth transitions

- Dashboard: Page-load staggered card reveals (each card delayed by 80ms)

- Sidebar nav: Smooth active indicator that slides between items

- Modals/Drawers: Slide-in from right for forms, fade+scale for confirmations

- Tables: Row hover lift effect (translateY -2px + shadow)

- Numbers: Animate numeric changes with spring physics




---




## PROJECT STRUCTURE




```

src/

├── assets/

│   └── images/         # placeholder images (use picsum.photos or unsplash source URLs)

├── components/

│   ├── common/

│   │   ├── Button.jsx

│   │   ├── Badge.jsx

│   │   ├── Modal.jsx

│   │   ├── Drawer.jsx

│   │   ├── Table.jsx

│   │   ├── StatCard.jsx

│   │   ├── Avatar.jsx

│   │   ├── Tooltip.jsx

│   │   ├── Pagination.jsx

│   │   ├── SearchBar.jsx

│   │   ├── Notification.jsx

│   │   └── ConfirmDialog.jsx

│   ├── layout/

│   │   ├── LandingLayout.jsx

│   │   ├── DashboardLayout.jsx   # shared shell for Admin/Accountant

│   │   ├── MemberLayout.jsx      # mobile-first shell

│   │   ├── Sidebar.jsx

│   │   ├── TopBar.jsx

│   │   └── Footer.jsx

│   ├── landing/

│   │   ├── HeroSection.jsx

│   │   ├── StatsBar.jsx

│   │   ├── AboutSection.jsx

│   │   ├── FeaturesSection.jsx

│   │   ├── HowItWorksSection.jsx

│   │   ├── TestimonialsSection.jsx

│   │   ├── PricingSection.jsx

│   │   ├── FAQSection.jsx

│   │   ├── CTASection.jsx

│   │   └── LandingFooter.jsx

│   ├── dashboard/

│   │   ├── OverviewCards.jsx

│   │   ├── SpendingChart.jsx

│   │   ├── TransactionTable.jsx

│   │   ├── InsightPanel.jsx

│   │   └── QuickActions.jsx

│   └── charts/

│       ├── DonutChart.jsx        # Recharts

│       ├── LineChart.jsx

│       └── BarChart.jsx

├── pages/

│   ├── Landing.jsx

│   ├── Auth/

│   │   ├── Login.jsx

│   │   ├── Register.jsx          # Cooperative registration

│   │   └── ForgotPassword.jsx

│   ├── SuperAdmin/

│   │   ├── Dashboard.jsx

│   │   ├── Cooperatives.jsx

│   │   ├── Users.jsx

│   │   ├── Reports.jsx

│   │   ├── Subscriptions.jsx

│   │   └── Settings.jsx

│   ├── Admin/

│   │   ├── Dashboard.jsx

│   │   ├── Members.jsx

│   │   ├── Savings.jsx

│   │   ├── Loans.jsx

│   │   ├── Shares.jsx

│   │   ├── Dividends.jsx

│   │   ├── Roles.jsx

│   │   ├── Reports.jsx

│   │   └── Settings.jsx

│   ├── Accountant/

│   │   ├── Dashboard.jsx

│   │   ├── RecordTransaction.jsx

│   │   ├── Transactions.jsx

│   │   └── Reports.jsx

│   └── Member/

│       ├── Dashboard.jsx

│       ├── MySavings.jsx

│       ├── MyLoans.jsx

│       ├── MyShares.jsx

│       ├── Transactions.jsx

│       └── Profile.jsx

├── hooks/

│   ├── useAuth.js

│   ├── useCountUp.js             # animated number counter

│   ├── useInView.js

│   └── usePagination.js

├── context/

│   ├── AuthContext.jsx

│   └── CooperativeContext.jsx

├── data/

│   └── seed.js                   # all mock data

├── services/

│   ├── api.js                    # axios base instance, interceptors, token handling

│   ├── authService.js

│   ├── cooperativeService.js

│   ├── memberService.js

│   ├── savingsService.js

│   ├── loanService.js

│   ├── shareService.js

│   └── reportService.js

├── utils/

│   ├── formatCurrency.js

│   ├── formatDate.js

│   └── roleGuard.js

├── router/

│   └── index.jsx                 # React Router v6, role-based protected routes

└── App.jsx

```




---




## SEED DATA (`src/data/seed.js`)




Include realistic mock data:




```js

// Cooperatives (multi-tenant)

export const cooperatives = [

  { id: "coop-001", name: "Umurimo SACCO", location: "Kigali, Rwanda", membersCount: 142, totalSavings: 15800000, totalLoans: 4200000, status: "active", plan: "premium", createdAt: "2022-03-15" },

  { id: "coop-002", name: "Twigire Cooperative", location: "Musanze, Rwanda", membersCount: 87, totalSavings: 8400000, totalLoans: 1900000, status: "active", plan: "basic", createdAt: "2023-01-10" },

  { id: "coop-003", name: "Ejo Heza Savings", location: "Huye, Rwanda", membersCount: 210, totalSavings: 32000000, totalLoans: 9100000, status: "active", plan: "premium", createdAt: "2021-07-22" },

]




// Users per cooperative — roles: super_admin, admin, secretary, member

export const users = [ /* 20+ users with name, email, phone, role, cooperativeId, avatar, joinedAt, status */ ]




// Members with full profile

export const members = [

  { id: "mem-001", coopId: "coop-001", name: "Aline Uwimana", memberId: "ECA-001", shares: 12, savingsBalance: 980000, loanBalance: 200000, dividendEarned: 45000, status: "active", joinedAt: "2022-04-10", phone: "+250 788 123 456" },

  /* ... 15+ members */

]




// Saving transactions

export const savingsTransactions = [

  { id: "txn-001", memberId: "mem-001", coopId: "coop-001", type: "deposit", amount: 50000, date: "2024-05-01", recordedBy: "secretary-01", note: "Monthly contribution", balance: 980000 },

  /* ... 50+ transactions */

]




// Loan records

export const loans = [

  { id: "loan-001", memberId: "mem-001", coopId: "coop-001", principal: 500000, interestRate: 12, termMonths: 12, monthlyPayment: 44333, totalRepaid: 88666, remainingBalance: 411334, status: "active", issuedAt: "2024-01-15", dueDate: "2025-01-15", approvedBy: "admin-01" },

  /* ... */

]




// Share records

export const shares = [

  { memberId: "mem-001", coopId: "coop-001", numberOfShares: 12, pricePerShare: 10000, totalValue: 120000, purchasedAt: "2022-04-10", dividendRate: 8 },

  /* ... */

]




// Dividend payouts

export const dividends = [

  { id: "div-001", coopId: "coop-001", period: "2023 Annual", totalPool: 3200000, paidAt: "2024-01-10", perShareValue: 800 },

]




// Notifications

export const notifications = [

  { id: "n-001", userId: "admin-01", message: "Aline Uwimana submitted a loan application", type: "loan_request", read: false, createdAt: "2024-05-15T09:30:00Z" },

  /* ... */

]

```




---




## SECTION 1 — LANDING PAGE (`/`)




**Structure mirrors Image 1 exactly:** Navbar → Hero → Stats Bar → About → Features → How It Works → Testimonials → Pricing → FAQ → CTA → Footer




### 1.1 Navbar

- Logo (left): Shield icon + "MemberFund" wordmark in Sora bold

- Nav links: Home, About, Features, How It Works, Pricing, Contact

- Right: "Sign In" ghost button + "Get Started" filled green button

- On scroll: navbar becomes frosted glass (`backdrop-blur-md bg-white/80`) with shadow

- Mobile: hamburger → full-screen slide-down menu




### 1.2 Hero Section

- Left: Large headline "Empowering **Cooperatives** to Grow Together" (keyword highlighted in green)

- Subtext: "A modern savings & loan management platform built for African cooperatives — transparent, secure, and simple to use."

- Two CTAs: "Start Free Trial" (green filled) + "Book a Demo" (outline)

- Social proof: "2,400+ members trust MemberFund" with stacked avatars + star rating

- Right: Floating dashboard mockup card showing total savings, recent transactions snippet, and a mini donut chart — animate with floating up-down motion (CSS keyframe)

- Background: Subtle mesh gradient (navy → white diagonal) with dot grid pattern overlay




**Animation:** All left-column elements enter staggered (0ms, 100ms, 200ms, 300ms fade-in-up). Dashboard card enters from right with slight scale-up.




### 1.3 Stats Bar

- 4 animated counters: `3,500+ Members` | `RWF 50M+ Saved` | `98% Repayment Rate` | `15+ Cooperatives`

- Each counter uses count-up animation triggered on scroll-into-view

- Thin separator lines between each stat

- Background: dark navy strip




### 1.4 About Section ("Have any concerns? We're just a message away")

- Left: Real photo placeholder (happy cooperative group photo) with a floating badge "Est. 2020"

- Right: Heading, paragraph explaining MemberFund's mission, contact info (email + phone), and a small team-faces row

- Right side also has a second smaller photo (portrait, cooperative member)




### 1.5 Features Section ("Everything Your Cooperative Needs")

- Heading centered, subtext

- **Horizontal scrolling marquee** (Framer Motion animate x: 0 → -50%, infinite, 20s, pause on hover) with feature cards:

  - 💰 Savings Management

  - 🏦 Loan Processing

  - 📊 Share Management & Dividends

  - 👥 Multi-Role Access Control

  - 📱 Mobile-First Member Portal

  - 📈 Real-Time Reports & Analytics

  - 🔔 Automated Notifications

  - 🔐 Role-Based Permissions

  - 📋 Audit Trail & History

  - 💬 In-App Messaging

  - 🏷️ Custom Cooperative Branding

  - 📤 Export to PDF/Excel

- Each card: white bg, rounded-2xl, icon (colored), title, 1-line description, subtle hover lift




### 1.6 How It Works Section

- 3-step horizontal flow with connecting dotted line:

  1. "Register Your Cooperative" — Cooperative admin signs up and configures settings

  2. "Add Members & Assign Roles" — Invite members, set their roles and permissions

  3. "Manage Savings & Grow" — Record transactions, track loans, distribute dividends

- Each step: numbered circle (green), icon, heading, description

- Animate: steps appear left-to-right on scroll




### 1.7 Meet the Experts / Testimonials

- Section title: "Trusted By Cooperative Leaders Across Africa"

- Left: Large testimonial quote card with 5-star rating, quote text, member photo, name + cooperative

- Auto-sliding carousel — 3 testimonials cycling every 4 seconds with smooth fade

- Below: 4 team/support staff cards with photo, name, role (e.g., "Financial Advisor", "Support Lead")




### 1.8 Pricing Section

Three tiers: **Basic | Growth | Premium**

- Basic (Free): Up to 30 members, savings management, basic reports

- Growth (RWF 15,000/mo): Up to 100 members, loans, shares, custom roles, CSV export

- Premium (RWF 35,000/mo): Unlimited members, dividends, advanced analytics, API access, white-label

- Each card: clean white box with plan name header (green for Growth = highlighted/recommended), feature checklist, CTA button

- Annual toggle (show 20% discount)




### 1.9 FAQ Section

- Accordion style, 8–10 FAQs:

  - How is data secured?

  - Can multiple cooperatives use the same platform?

  - How are loan interest rates configured?

  - Can members apply for loans online?

  - Is there a mobile app?

  - How are dividends calculated?

  - Can I export reports?

  - What happens if a member defaults?

- Smooth expand/collapse animation (Framer Motion AnimatePresence)




### 1.10 CTA Section ("Ready to Begin Your MemberFund Journey?")

- Left: Contact form — Name, Email, Cooperative Name, Message, "Submit Message" green button

- Right: Large decorative card/image placeholder with overlay badge (happy cooperative group)

- Background: light navy wash




### 1.11 Footer

- Left: Logo + tagline + "Book Appointment" / "Get Started" button + newsletter email subscribe row

- Middle columns: Quick Links, Company (About, FAQ, Privacy Policy, Terms), Support (Help, Reviews, Therapy Guide — replace with: Help Center, API Docs, Contact Support)

- Right: Phone number, email, office address

- Social icons row

- Bottom: Copyright line




---

## SECTION 2 — AUTHENTICATION PAGES




### 2.1 Login Page

- Split layout: Left decorative panel (dark navy with logo, tagline, testimonial quote)

- Right: White form panel — "Welcome back" heading, Email + Password fields, "Remember me" checkbox, Forgot Password link, "Sign In" green button, divider, OAuth placeholder (Google)

- Below form: "Don't have an account? Register your cooperative"

- Form validation with inline error messages (red border + shake animation)




### 2.2 Cooperative Registration

- Multi-step form (3 steps with progress indicator):

  - Step 1: Cooperative Info — Name, Registration Number, Location, Type (SACCO / Cooperative / Club)

  - Step 2: Admin Account — Full Name, Email, Phone, Password, Confirm Password

  - Step 3: Plan Selection — Basic / Growth / Premium cards, pick one, submit

- Smooth step transition animation (slide-left)




### 2.3 Forgot Password

- Simple centered card: email input + "Send Reset Link" button

- Success state: animated check icon + instruction text




---


Complete section 1 and 2 I will gave you prompt of section 3 let me know once you complete everything in section 1 and 2.


## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
