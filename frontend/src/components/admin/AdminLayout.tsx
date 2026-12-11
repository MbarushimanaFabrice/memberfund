import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Wallet,
  Landmark,
  PieChart,
  Gift,
  BarChart3,
  History,
  Settings,
} from "lucide-react";
import { Guard } from "@/components/app/guard";
import { DashboardShell, type NavigationGroup } from "@/components/dashboard/DashboardShell";

const groups: NavigationGroup[] = [
  {
    label: "Main Menu",
    items: [
      { to: "/admin", label: "Overview", icon: LayoutDashboard, perm: "reports.view" },
      { to: "/admin/members", label: "Members", icon: Users, perm: "members.view" },
      {
        to: "/admin/roles",
        label: "Roles & Permissions",
        icon: ShieldCheck,
        perm: "settings.manage",
      },
    ],
  },
  {
    label: "Other menu",
    items: [
      { to: "/admin/savings", label: "Savings", icon: Wallet, perm: "savings.view" },
      { to: "/admin/loans", label: "Loans", icon: Landmark, perm: "loans.view" },
      { to: "/admin/shares", label: "Shares", icon: PieChart, perm: "shares.view" },
      { to: "/admin/dividends", label: "Dividends", icon: Gift, perm: "dividends.view" },
      { to: "/admin/reports", label: "Reports", icon: BarChart3, perm: "reports.view" },
      { to: "/admin/audit", label: "Audit Log", icon: History, perm: "audit.view" },
    ],
  },
  {
    label: "Help & Settings",
    items: [
      {
        to: "/admin/settings",
        label: "Cooperative Profile",
        icon: Settings,
        perm: "settings.manage",
      },
    ],
  },
];

export function AdminLayout() {
  return (
    <Guard portal="admin">
      <DashboardShell groups={groups} />
    </Guard>
  );
}
