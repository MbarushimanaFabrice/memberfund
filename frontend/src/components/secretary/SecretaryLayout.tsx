import {
  LayoutDashboard,
  PlusCircle,
  ListChecks,
  Users,
  BarChart3,
  Landmark,
  PieChart,
  Gift,
  History,
} from "lucide-react";
import { Guard } from "@/components/app/guard";
import { DashboardShell, type NavigationGroup } from "@/components/dashboard/DashboardShell";

const groups: NavigationGroup[] = [
  { label: "Main Menu", items: [{ to: "/secretary", label: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Other menu",
    items: [
      { to: "/secretary/record", label: "Record Saving", icon: PlusCircle, perm: "savings.record" },
      {
        to: "/secretary/transactions",
        label: "View Transactions",
        icon: ListChecks,
        perm: "savings.view",
      },
      { to: "/secretary/members", label: "View Members", icon: Users, perm: "members.view" },
    ],
  },
  {
    // Only shown to staff whose role has these extra permissions.
    label: "More tools",
    items: [
      { to: "/admin/loans", label: "Loans", icon: Landmark, perm: "loans.view" },
      { to: "/admin/shares", label: "Shares", icon: PieChart, perm: "shares.view" },
      { to: "/admin/dividends", label: "Dividends", icon: Gift, perm: "dividends.view" },
      { to: "/admin/audit", label: "Audit Log", icon: History, perm: "audit.view" },
    ],
  },
  {
    label: "Help & Settings",
    items: [
      { to: "/secretary/reports", label: "Savings Report", icon: BarChart3, perm: "reports.view" },
    ],
  },
];

export function SecretaryLayout() {
  return (
    <Guard portal="secretary">
      <DashboardShell groups={groups} />
    </Guard>
  );
}
