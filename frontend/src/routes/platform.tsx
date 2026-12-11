import { createFileRoute } from "@tanstack/react-router";
import { Building2, CreditCard, History, Mail, Users, Wrench } from "lucide-react";
import { Guard } from "@/components/app/guard";
import { DashboardShell, type NavigationGroup } from "@/components/dashboard/DashboardShell";

export const Route = createFileRoute("/platform")({
  component: PlatformLayout,
});

const groups: NavigationGroup[] = [
  {
    label: "Platform",
    items: [
      { to: "/platform", label: "Cooperatives", icon: Building2 },
      { to: "/platform/users", label: "Users", icon: Users },
      { to: "/platform/plans", label: "Plans", icon: CreditCard },
      { to: "/platform/messages", label: "Contact Messages", icon: Mail },
      { to: "/platform/maintenance", label: "Maintenance", icon: Wrench },
      { to: "/platform/audit", label: "Audit Log", icon: History },
    ],
  },
];

function PlatformLayout() {
  return (
    <Guard portal="platform">
      <DashboardShell groups={groups} role="Platform" />
    </Guard>
  );
}
