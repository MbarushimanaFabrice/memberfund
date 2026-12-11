import { Home, Wallet, Landmark, PieChart, User } from "lucide-react";
import { Guard } from "@/components/app/guard";
import { DashboardShell, type NavigationGroup } from "@/components/dashboard/DashboardShell";

const groups: NavigationGroup[] = [
  {
    label: "Main Menu",
    items: [
      { to: "/member", label: "Home", icon: Home },
      { to: "/member/savings", label: "Savings", icon: Wallet },
      { to: "/member/loans", label: "Loans", icon: Landmark },
      { to: "/member/shares", label: "Shares", icon: PieChart },
    ],
  },
  {
    label: "Help & Settings",
    items: [{ to: "/member/profile", label: "Profile", icon: User }],
  },
];

export function MemberLayout() {
  return (
    <Guard portal="member">
      <DashboardShell groups={groups} role="Member" member />
    </Guard>
  );
}
