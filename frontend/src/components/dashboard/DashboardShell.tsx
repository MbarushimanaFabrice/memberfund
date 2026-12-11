import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Search,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { EmailNotificationsSwitch } from "@/components/app/email-settings";
import { useMaintenanceAlerts } from "@/components/app/maintenance";
import { ActiveSessions, useSessionWatch } from "@/components/app/sessions";
import { NotificationBell } from "@/components/app/notifications";
import { UserAvatar } from "@/components/app/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { api, errorMessage } from "@/lib/api/client";
import { homeFor, logout, switchCooperative, useCan, useSession } from "@/lib/auth/session";
import { label } from "@/lib/format";
import { cn } from "@/lib/utils";
import colorLogo from "@/assets/memberfund-horizontal-color.png";

export type NavigationItem = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  perm?: string;
};
export type NavigationGroup = { label: string; items: NavigationItem[] };

const ROOTS = ["/admin", "/secretary", "/member", "/platform"];

export function SidebarItem({
  to,
  label,
  icon: Icon,
  active,
  compact,
  onNavigate,
}: NavigationItem & { active: boolean; compact?: boolean; onNavigate?: () => void }) {
  return (
    <Button
      asChild
      variant="ghost"
      className={cn(
        "relative h-11 w-full justify-start gap-3 px-3 text-sm rounded-xl",
        active
          ? "bg-secondary text-secondary-foreground hover:bg-secondary before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-primary"
          : "text-body hover:bg-muted",
        compact && "justify-center px-0",
      )}
    >
      <Link
        to={to}
        title={label}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
      >
        <Icon className="size-[18px] shrink-0" />
        <span className={compact ? "sr-only" : "hidden lg:inline"}>{label}</span>
      </Link>
    </Button>
  );
}

export function DashboardShell({
  groups,
  role,
  member = false,
}: {
  groups: NavigationGroup[];
  role?: string;
  member?: boolean;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const session = useSession();
  const can = useCan();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState("");
  const [emailSettingsOpen, setEmailSettingsOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  useSessionWatch();
  // The platform team posts these, so they get the strip but not the pop-up.
  const maintenance = useMaintenanceAlerts({ popup: role !== "Platform" });
  useEffect(() => {
    const preference = localStorage.getItem("memberfund-theme");
    const enabled = preference === "dark";
    setDark(enabled);
    document.documentElement.dataset["theme"] = enabled ? "dark" : "light";
    return () => {
      delete document.documentElement.dataset["theme"];
    };
  }, []);
  function toggleTheme(enabled: boolean) {
    setDark(enabled);
    document.documentElement.dataset["theme"] = enabled ? "dark" : "light";
    localStorage.setItem("memberfund-theme", enabled ? "dark" : "light");
  }
  const membership = session.activeMembership;
  const coop = membership?.cooperative;
  const { fullName, avatarUrl } = session.user;
  const roleName = role ?? membership?.role.name ?? "Member";
  const subtitle = coop && role !== "Platform" ? `${coop.name} · ${roleName}` : roleName;
  const visible = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.perm || can(item.perm)),
    }))
    .filter((group) => group.items.length > 0);
  const allItems = visible.flatMap((g) => g.items);
  const matches = query
    ? allItems.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()))
    : [];
  const brand =
    coop?.primaryColor && role !== "Platform"
      ? ({ "--primary": coop.primaryColor, "--ring": coop.primaryColor } as CSSProperties)
      : undefined;

  async function signOut() {
    await logout();
    await navigate({ to: "/login" });
  }
  async function changeCooperative(id: string) {
    try {
      const next = await switchCooperative(id);
      await navigate({ to: homeFor(next) });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  async function resendVerification() {
    try {
      await api.post("/auth/resend-verification");
      toast.success("Verification email sent");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  function navigation(mobile: boolean) {
    return (
      <div className={cn("flex h-full flex-col", mobile && "[&_a_span]:inline")}>
        <div className="h-24 flex items-center gap-2 px-5 border-b border-border shrink-0">
          {collapsed && !mobile ? (
            <Wallet className="size-6 text-primary mx-auto" aria-label="MemberFund" />
          ) : (
            <div className={cn("flex-1 min-w-0", !mobile && "hidden lg:block")}>
              <img
                src={colorLogo}
                alt="MemberFund"
                className={cn("h-9 w-36 object-contain object-left", dark && "brightness-0 invert")}
              />
              <p className="mt-1 text-caption text-muted-foreground truncate">{subtitle}</p>
            </div>
          )}
          {!mobile && (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 size-6"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <ChevronRight /> : <ChevronLeft />}
            </Button>
          )}
        </div>
        <nav
          aria-label={`${roleName} navigation`}
          className="flex-1 overflow-y-auto px-3 py-6 space-y-7"
        >
          {visible.map((group) => (
            <div key={group.label}>
              <p
                className={cn(
                  "mb-3 px-3 text-xs text-subtle",
                  mobile ? "block" : collapsed ? "sr-only" : "hidden lg:block",
                )}
              >
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <SidebarItem
                    key={item.to}
                    {...item}
                    active={
                      pathname === item.to ||
                      (!ROOTS.includes(item.to) && pathname.startsWith(item.to))
                    }
                    compact={collapsed && !mobile}
                    onNavigate={() => setMobileOpen(false)}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-border space-y-2">
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-body",
              collapsed && !mobile && "justify-center",
            )}
            title="Log Out"
            onClick={signOut}
          >
            <LogOut className="size-[18px]" />
            <span className={mobile ? "inline" : collapsed ? "sr-only" : "hidden lg:inline"}>
              Log Out
            </span>
          </Button>
          <div
            className={cn(
              "flex items-center justify-between gap-2 px-3 py-3",
              collapsed && !mobile && "flex-col px-0",
            )}
          >
            <div className="flex gap-3 items-center">
              <Moon className="size-[18px] text-body" />
              <label
                htmlFor={mobile ? "mobile-theme" : "desktop-theme"}
                className={mobile ? "text-xs" : collapsed ? "sr-only" : "hidden lg:inline text-xs"}
              >
                Dark mode
              </label>
            </div>
            <Switch
              id={mobile ? "mobile-theme" : "desktop-theme"}
              aria-label="Dark mode"
              checked={dark}
              onCheckedChange={toggleTheme}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell min-h-screen flex bg-background" style={brand}>
      <aside
        className={cn(
          "dashboard-sidebar hidden md:block sticky top-0 h-dvh shrink-0 border-r border-border bg-card transition-[width] duration-200",
          collapsed ? "w-20" : "w-20 lg:w-60",
        )}
      >
        {navigation(false)}
      </aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 max-w-[85vw] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>{roleName} navigation</SheetTitle>
          </SheetHeader>
          {navigation(true)}
        </SheetContent>
      </Sheet>
      <div className="flex-1 min-w-0">
        <div className="dashboard-topbar sticky top-0 z-30">
          <header className="h-24 flex items-center px-4 md:px-7 gap-3 border-b border-border bg-card">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden shrink-0"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu />
            </Button>
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-body" />
              <Input
                aria-label="Search pages"
                placeholder="Search anything here"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 text-xs"
              />
              {query && (
                <div className="absolute z-30 top-full left-0 right-0 rounded-xl border border-border bg-popover p-2 shadow-card">
                  {matches.length ? (
                    matches.map((item) => (
                      <Button
                        key={item.to}
                        asChild
                        variant="ghost"
                        className="w-full justify-start"
                      >
                        <Link to={item.to} onClick={() => setQuery("")}>
                          <item.icon className="size-4" />
                          {item.label}
                        </Link>
                      </Button>
                    ))
                  ) : (
                    <p className="p-3 text-xs text-muted-foreground">No pages found</p>
                  )}
                </div>
              )}
            </div>
            <div className="ml-auto flex items-center gap-3 sm:gap-5">
              <NotificationBell />
              <div className="h-7 w-px bg-border" />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-auto p-0 gap-2 sm:gap-3 text-foreground">
                    <UserAvatar name={fullName} src={avatarUrl} />
                    <div className="hidden sm:block text-left">
                      <span className="block text-sm font-semibold">{fullName}</span>
                      <span className="block text-caption font-normal text-muted-foreground mt-0.5">
                        {roleName}
                      </span>
                    </div>
                    <ChevronDown className="size-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52">
                  <DropdownMenuLabel>{fullName}</DropdownMenuLabel>
                  {membership && (
                    <DropdownMenuItem asChild>
                      <Link to="/member/profile">Profile</Link>
                    </DropdownMenuItem>
                  )}
                  {session.portals.length > 1 && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                        Switch view
                      </DropdownMenuLabel>
                      {session.portals.map((portal) => (
                        <DropdownMenuItem key={portal} asChild>
                          <Link to={`/${portal}`}>{label(portal)} portal</Link>
                        </DropdownMenuItem>
                      ))}
                    </>
                  )}
                  {session.memberships.length > 0 && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                        Cooperatives
                      </DropdownMenuLabel>
                      {session.memberships.map((item) => (
                        <DropdownMenuItem
                          key={item.id}
                          disabled={item.status !== "active" || item.id === membership?.id}
                          onSelect={() => void changeCooperative(item.id)}
                        >
                          <span className="flex-1">{item.cooperative.name}</span>
                          {item.id === membership?.id && <Check className="size-3.5" />}
                        </DropdownMenuItem>
                      ))}
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setEmailSettingsOpen(true)}>
                    Notification settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setSessionsOpen(true)}>
                    Active sessions
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void signOut()}>Log Out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          {maintenance.banner}
        </div>
        {maintenance.dialog}
        <Dialog open={sessionsOpen} onOpenChange={setSessionsOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Active sessions</DialogTitle>
              <DialogDescription>
                Every device signed in to your account. Sign out any you don't recognise.
              </DialogDescription>
            </DialogHeader>
            {sessionsOpen && <ActiveSessions />}
          </DialogContent>
        </Dialog>
        <Dialog open={emailSettingsOpen} onOpenChange={setEmailSettingsOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Notification settings</DialogTitle>
              <DialogDescription>
                Applies to you in every cooperative and dashboard you use.
              </DialogDescription>
            </DialogHeader>
            {emailSettingsOpen && <EmailNotificationsSwitch />}
          </DialogContent>
        </Dialog>
        {coop?.status === "deactivated" && role !== "Platform" && (
          <div role="status" className="px-4 md:px-7 py-2 text-xs bg-warning-soft text-warning">
            This cooperative is deactivated. Records can be viewed and exported, but not changed.
          </div>
        )}
        {!session.user.emailVerified && (
          <div
            role="status"
            className="px-4 md:px-7 py-2 text-xs bg-info-soft text-info flex flex-wrap items-center gap-2"
          >
            Please confirm your email address ({session.user.email}).
            <button className="underline font-semibold" onClick={() => void resendVerification()}>
              Resend email
            </button>
          </div>
        )}
        <main className={cn("p-4 md:p-7 xl:p-8", member && "pb-24 md:pb-8")}>
          <Outlet />
        </main>
      </div>
      {member && (
        <nav className="mobile-nav md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur border-t border-border">
          <ul className="grid grid-cols-5">
            {allItems.map((item) => (
              <li key={item.to}>
                <Button
                  variant="ghost"
                  asChild
                  className={cn(
                    "w-full h-16 rounded-none",
                    pathname === item.to ? "text-primary bg-secondary/60" : "text-muted-foreground",
                  )}
                >
                  <Link to={item.to} className="flex flex-col gap-1 text-xs">
                    <item.icon className="size-5" />
                    {item.label}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
