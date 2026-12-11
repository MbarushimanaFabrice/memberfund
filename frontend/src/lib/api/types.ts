// Response shapes of the MemberFund API (see backend/docs/api-endpoints.md).

export type Portal = "platform" | "admin" | "secretary" | "member";
export type CoopStatus = "pending" | "active" | "rejected" | "suspended" | "deactivated";

export type CoopSummary = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  currency: string;
  status: CoopStatus;
  planCode: string;
};

export type Membership = {
  id: string;
  memberNumber: string;
  role: { id: string; name: string; systemKey: string | null };
  status: string;
  cooperative: CoopSummary;
};

export type Session = {
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    emailVerified: boolean;
    isPlatformAdmin: boolean;
  };
  activeMembership: Membership | null;
  memberships: Membership[];
  permissions: string[];
  portals: Portal[];
  defaultPortal: Portal | "select-cooperative";
};

export type SessionPayload = Session & { accessToken: string; expiresIn: number };

export type MemberRef = {
  id: string;
  memberNumber: string;
  fullName: string;
  avatarUrl: string | null;
};
export type UserRef = { id: string; fullName: string };

export type Member = MemberRef & {
  role: { id: string; name: string };
  status: string;
  shares: number;
  savings: number;
  loanOutstanding: number;
  joinedAt: string;
  email: string | null;
  phone: string | null;
};

export type MemberDetail = Member & {
  nationalId: string | null;
  monthlyContribution: number;
  overview: {
    savings: number;
    loanOutstanding: number;
    shares: number;
    shareValue: number;
    dividendsEarned: number;
  };
};

export type MemberMatch = MemberRef & { savings: number };

export type SavingsTxn = {
  id: string;
  reference: string;
  member: MemberRef;
  type: "deposit" | "withdrawal" | "dividend_credit" | "reversal";
  direction: 1 | -1;
  amount: number;
  balanceAfter: number;
  txnDate: string;
  note: string | null;
  status: "confirmed" | "reversed";
  recordedBy: UserRef;
  createdAt: string;
};

export type FeedItem = {
  id: string;
  date: string;
  member: MemberRef;
  kind: "deposit" | "withdrawal" | "loan_disbursement" | "loan_repayment" | "dividend" | "loan";
  amount: number;
  by: string;
  status: string;
  /** Savings movements have a receipt; loan rows don't. */
  hasReceipt?: boolean;
};

export type Installment = {
  seq: number;
  dueDate: string;
  principal: number;
  interest: number;
  penalty: number;
  amountDue: number;
  amountPaid: number;
  status: "upcoming" | "due" | "partial" | "paid" | "overdue";
};

export type Loan = {
  id: string;
  reference: string;
  member: MemberRef;
  amountRequested: number;
  principal: number | null;
  purpose: string;
  purposeNote: string | null;
  termMonths: number;
  annualRate: number | null;
  interestType: "simple" | "reducing" | null;
  monthlyPayment: number | null;
  totalPayable: number | null;
  paid: number;
  outstanding: number;
  status: string;
  appliedAt: string;
  reviewedBy: UserRef | null;
  rejectionReason: string | null;
  nextDueDate: string | null;
  paidPercent: number;
};

export type LoanDetail = Loan & {
  schedule: Installment[];
  repayments?: {
    id: string;
    amount: number;
    paidOn: string;
    method: string;
    recordedBy: UserRef;
  }[];
};

export type LoanSettings = {
  maxLoanToSavingsRatio: number;
  interestType: "simple" | "reducing";
  annualRate: number;
  latePenaltyRate: number;
  allowedTerms: number[];
  guarantorRequired: boolean;
  maxOpenLoans: number;
  version: string;
};

export type Eligibility = {
  eligible: boolean;
  maxAmount: number;
  reasons: string[];
  allowedTerms: number[];
  annualRate: number;
  interestType: "simple" | "reducing";
  guarantorRequired: boolean;
  purposes: string[];
};

export type Role = {
  id: string;
  name: string;
  description: string | null;
  systemKey: string | null;
  isFixed: boolean;
  memberCount: number;
  permissions: string[];
  version: string;
};

export type PermissionGroup = { group: string; items: { key: string; label: string }[] };

export type InviteLink = {
  id: string;
  label: string | null;
  url: string;
  expiresAt: string | null;
  maxUses: number | null;
  useCount: number;
  status: string;
  createdBy: UserRef;
  createdAt: string;
};

export type JoinRequest = {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  nationalId: string | null;
  message: string | null;
  inviteLink: { id: string; label: string | null };
  status: string;
  createdAt: string;
  rejectionReason: string | null;
};

export type MyJoinRequest = {
  id: string;
  cooperative: CoopSummary;
  status: string;
  createdAt: string;
  rejectionReason: string | null;
};

export type InvitationPreview = {
  cooperative: {
    name: string;
    logoUrl: string | null;
    description: string | null;
    location: string | null;
    type: string;
    memberCount: number;
  };
  expiresAt: string | null;
};

export type SharesSummary = {
  totalShares: number;
  pricePerShare: number;
  totalCapital: number;
  shareholders: number;
};

export type ShareHolder = {
  member: MemberRef;
  shares: number;
  value: number;
  firstPurchase: string | null;
  lastPurchase: string | null;
};

export type PurchaseRequest = {
  id: string;
  member?: MemberRef;
  shares: number;
  status: string;
  createdAt: string;
  pricePerShare?: number;
};

export type Dividend = {
  id: string;
  periodLabel: string;
  totalPool: number;
  perShare: number | null;
  method: string;
  status: string;
  distributedAt: string | null;
  declaredBy: UserRef;
};

export type DividendPreview = {
  previewId: string;
  perShare: number | null;
  totalShares: number;
  eligibleMembers: number;
  rows: { member: MemberRef; shares: number; amount: number }[];
  remainder: number;
};

export type Overview = {
  totalSavings: { value: number; deltaPct: number | null };
  totalMembers: { value: number; newThisPeriod: number };
  activeLoans: { outstanding: number; deltaPct: number | null; repaymentProgressPct: number };
  monthlyContributions: { value: number; deltaPct: number | null; contributors: number };
};

export type TrendPoint = {
  month: string;
  label: string;
  deposits: number;
  net: number;
  closingBalance: number;
};

export type Slice = { name: string; value: number };

export type Insights = {
  membersNotContributedThisMonth: number;
  overdueLoans: { loanId: string; daysOverdue: number }[];
  nextDividendEvent: { date: string; daysAway: number } | null;
  pendingJoinRequests: number;
  pendingLoanApplications: number;
};

export type CalendarEvent = {
  id: string | null;
  type: "meeting" | "dividend" | "loan_due" | "other";
  title: string;
  date: string;
  derived: boolean;
};

export type SecretaryDashboard = {
  todayDeposits: { amount: number; count: number };
  monthDeposits: { amount: number; deltaPct: number | null };
  contribution: { contributed: number; totalMembers: number; pct: number };
};

export type SavingsSummary = {
  totalPool: number;
  monthDeposits: number;
  monthWithdrawals: number;
  activeContributors: number;
  totalMembers: number;
};

export type SavingsReport = {
  monthly: {
    month: string;
    label: string;
    deposits: number;
    withdrawals: number;
    net: number;
    balance: number;
  }[];
  totals: {
    deposits: number;
    withdrawals: number;
    net: number;
    closingBalance: number;
    openingBalance: number;
    savers: number;
  };
  previous: { deposits: number; withdrawals: number; net: number; savers: number };
  topSavers: { member: MemberRef; deposits: number }[];
};
export type LoansReport = {
  monthly: { month: string; label: string; disbursed: number; repaid: number }[];
  portfolio: {
    active: number;
    overdue: number;
    paidOff: number;
    outstanding: number;
    repaymentRate: number;
    overdueAmount: number;
  };
  totals: { disbursed: number; loans: number; repaid: number };
  previous: { disbursed: number; loans: number; repaid: number };
  byStatus: { status: string; count: number }[];
  byPurpose: { purpose: string; count: number; principal: number }[];
};
export type SharesReport = {
  distribution: Slice[];
  totals: { shares: number; capital: number; holders: number; price: number };
  topHolders: { name: string; shares: number }[];
  monthly: { month: string; label: string; bought: number; redeemed: number }[];
  period: { bought: number; redeemed: number };
  previous: { bought: number; redeemed: number };
};
export type DividendsReport = {
  history: {
    periodLabel: string;
    totalPool: number;
    perShare: number | null;
    eligibleMembers: number;
    status: string;
  }[];
  perMember: { member: MemberRef; total: number }[];
  totals: { distributed: number; declarations: number; membersPaid: number };
};
export type ActivityReport = {
  monthsInRange: number;
  totals: {
    members: number;
    active: number;
    contributed: number;
    regular: number;
    newMembers: number;
  };
  monthly: { month: string; label: string; contributors: number; newMembers: number }[];
  regularity: { label: string; members: number }[];
  activeVsInactive: { active: number; inactive: number };
  contributionFrequency: {
    member: MemberRef;
    monthsContributed: number;
    lastContribution: string | null;
  }[];
};

export type AuditEntry = {
  id: number;
  createdAt: string;
  actor: { id: string | null; label: string };
  action: string;
  resourceType: string;
  resourceId: string | null;
  oldValues: unknown;
  newValues: unknown;
  ip: string | null;
  device: string;
};

export type ActivityEntry = {
  id: number;
  createdAt: string;
  actor: { id: string | null; label: string };
  action: string;
  title: string;
  category: string;
  success: boolean;
  ip: string | null;
  deviceType: "Desktop" | "Mobile" | "Tablet" | "Script" | "Unknown";
  os: string;
  browser: string;
};

export type CoopSettings = {
  name: string;
  registrationNumber: string | null;
  type: string;
  description: string | null;
  location: string | null;
  phone: string | null;
  email: string | null;
  currency: string;
  timezone: string;
  fiscalYearStartMonth: number;
  logoUrl: string | null;
  primaryColor: string | null;
  status: CoopStatus;
  rejectionReason: string | null;
  plan: { code: string; name: string; maxMembers: number | null; features: string[] };
  usage: { members: number };
  version: string;
};

export type CoopNotifications = {
  memberJoined: boolean;
  loanApproved: boolean;
  overduePayment: boolean;
  dividendDistributed: boolean;
};

export type MemberPreferences = {
  deposit: boolean;
  loanApproval: boolean;
  paymentReminder: boolean;
  dividend: boolean;
};

export type MyDashboard = {
  firstName: string;
  totalSavings: number;
  savingsDeltaPct: number | null;
  loanBalance: number;
  shareValue: number;
  dividendEarned: number;
  monthlyContribution: number;
  shares: number;
  nextPayment: { date: string; amount: number } | null;
  recentTransactions: SavingsTxn[];
  savingsTrend: { month: string; label: string; balance: number }[];
  insight: { eligibleLoanAmount: number; consecutiveMonthsSaved: number };
};

export type MySavings = {
  balance: number;
  trend: { month: string; label: string; balance: number }[];
  goal: { target: number; pct: number; projectedDate: string | null } | null;
};

export type MyLoans = {
  active: LoanDetail | null;
  pendingApplication: Loan | null;
  history: Loan[];
};

export type MyShares = {
  shares: number;
  pricePerShare: number;
  totalValue: number;
  dividendEarned: number;
  purchases: { date: string; type: string; shares: number; price: number; total: number }[];
  pendingRequests: PurchaseRequest[];
};

export type MyDividend = {
  periodLabel: string;
  shares: number;
  perShare: number | null;
  total: number;
  paidAt: string;
};

export type Profile = {
  fullName: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  nationalId: string | null;
  avatarUrl: string | null;
  memberNumber: string;
  cooperative: CoopSummary;
  joinedAt: string;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type FileJob = {
  id: string;
  type: string;
  format: string;
  status: "queued" | "running" | "done" | "failed";
  downloadUrl: string | null;
  result: {
    total?: number;
    created?: number;
    linked?: number;
    failed?: { row: number; name: string; reason: string }[];
  } | null;
  error: string | null;
};

export type PublicStats = {
  activeMembers: number;
  totalSavings: number;
  repaymentRate: number;
  cooperatives: number;
};

export type Plan = {
  code: string;
  name: string;
  price: number;
  currency: string;
  period: "free" | "monthly";
  maxMembers: number | null;
  features: string[];
  trialDays: number;
  highlight?: boolean;
};

export type PlatformStats = {
  cooperatives: { pending: number; active: number; suspended: number };
  users: number;
  members: number;
  totalSavings: number;
};

export type PlatformCoop = CoopSummary & {
  registrationNumber: string | null;
  location: string | null;
  type: string;
  memberCount: number;
  createdAt: string;
  founder: UserRef;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  cooperativeName: string | null;
  message: string;
  status: "new" | "read" | "archived";
  createdAt: string;
};

export type MaintenanceStatus = "upcoming" | "in_progress" | "completed" | "cancelled";

/** What everyone sees: on the sign-in page and in every dashboard. */
export type MaintenanceNotice = {
  id: string;
  title: string;
  message: string;
  startsAt: string;
  endsAt: string;
  status: MaintenanceStatus;
};

/** The platform team's view, with email and cancel details. */
export type MaintenanceAnnouncement = MaintenanceNotice & {
  notifyByEmail: boolean;
  emailedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
};

/** A savings receipt: the same data the PDF is printed from. */
export type SavingsReceipt = {
  reference: string;
  type: SavingsTxn["type"];
  description: string;
  direction: 1 | -1;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  txnDate: string;
  recordedAt: string;
  recordedBy: string;
  status: SavingsTxn["status"];
  note: string | null;
  currency: string;
  timezone: string;
  cooperative: {
    name: string;
    location: string;
    phone: string | null;
    email: string | null;
    registrationNumber: string | null;
  };
  member: { fullName: string; memberNumber: string; phone: string | null; email: string | null };
  statement: string;
};

/** A plan as the platform keeps it (with id and whether it is still offered). */
export type FullPlan = Plan & { id: string; isActive: boolean; sortOrder: number };

export type PlanRequest = {
  id: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  cooperative: { id: string; name: string };
  from: FullPlan;
  to: FullPlan;
  note: string | null;
  reason: string | null;
  requestedBy: string;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
};

/** The cooperative's plan screen in settings. */
export type PlanOverview = {
  current: FullPlan & { trialEndsAt: string | null };
  members: number;
  plans: FullPlan[];
  pending: PlanRequest | null;
  lastDecision: PlanRequest | null;
};
