import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Heart,
  LayoutDashboard,
  Users,
  Calendar,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Droplets,
  Building2,
  BarChart3,
  FileText,
  Shield,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { clearAuth } from "@/lib/auth";
import {
  getSocketStatus,
  onSocketStatusChange,
  type SocketStatus,
} from "@/lib/socket";

interface DashboardLayoutProps {
  children: ReactNode;
  userRole:
    | "donor"
    | "receiver"
    | "hospital"
    | "admin"
    | "camp_admin"
    | "super_admin";
  userName?: string;
}

export function DashboardLayout({
  children,
  userRole,
  userName = "User",
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [socketStatus, setSocketStatus] =
    useState<SocketStatus>(getSocketStatus());
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onSocketStatusChange((status) => {
      setSocketStatus(status);
    });

    return unsubscribe;
  }, []);

  const menuItems = {
    donor: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Droplets, label: "My Donations", href: "/dashboard/donations" },
      {
        icon: Calendar,
        label: "Availability",
        href: "/dashboard/availability",
      },
      { icon: Bell, label: "Notifications", href: "/dashboard/notifications" },
      { icon: FileText, label: "My Profile", href: "/dashboard/profile" },
      { icon: Settings, label: "Settings", href: "/dashboard/settings" },
    ],
    receiver: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Droplets, label: "Blood Requests", href: "/dashboard/requests" },
      { icon: Search, label: "Find Donors", href: "/dashboard/find-donors" },
      { icon: Bell, label: "Notifications", href: "/dashboard/notifications" },
      { icon: Settings, label: "Settings", href: "/dashboard/settings" },
    ],
    hospital: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Droplets, label: "Blood Requests", href: "/dashboard/requests" },
      { icon: Search, label: "Find Donors", href: "/dashboard/find-donors" },
      { icon: Bell, label: "Notifications", href: "/dashboard/notifications" },
      { icon: Settings, label: "Settings", href: "/dashboard/settings" },
    ],
    admin: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Users, label: "Donors", href: "/dashboard/donors" },
      { icon: Droplets, label: "Requests", href: "/dashboard/requests" },
      { icon: Calendar, label: "Camps", href: "/dashboard/camps" },
      { icon: Search, label: "Donor Lookup", href: "/dashboard/lookup" },
      {
        icon: Building2,
        label: "Collaboration",
        href: "/dashboard/collaboration",
      },
      { icon: BarChart3, label: "Analytics", href: "/dashboard/analytics" },
      { icon: Shield, label: "Security Logs", href: "/dashboard/security" },
      { icon: Settings, label: "Settings", href: "/dashboard/settings" },
    ],
  };

  const resolvedRole =
    userRole === "camp_admin" || userRole === "super_admin"
      ? "admin"
      : userRole;
  const currentMenu = menuItems[resolvedRole];

  const roleLabels = {
    donor: "Donor",
    receiver: "Receiver",
    hospital: "Hospital",
    admin: "Admin",
  };

  const socketStatusLabel =
    socketStatus === "connected"
      ? "Live"
      : socketStatus === "connecting" || socketStatus === "reconnecting"
        ? "Connecting"
        : "Offline";

  const socketStatusClasses =
    socketStatus === "connected"
      ? "bg-success/10 text-success"
      : socketStatus === "connecting" || socketStatus === "reconnecting"
        ? "bg-warning/10 text-warning"
        : "bg-muted text-muted-foreground";

  const handleSignOut = () => {
    clearAuth();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transform transition-transform duration-200 lg:transform-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-border">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <Heart className="w-5 h-5 text-primary-foreground fill-current" />
              </div>
              <span className="text-lg font-display font-bold text-foreground">
                Red<span className="text-primary">Connect</span>
              </span>
            </Link>
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-muted"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 overflow-y-auto">
            <div className="space-y-1">
              {currentMenu.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-semibold">
                  {userName[0]}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {userName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {roleLabels[resolvedRole]}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-muted"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Search */}
            <div className="hidden md:block relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search donors, requests..."
                className="w-64 pl-10"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`hidden md:flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${socketStatusClasses}`}
              title={`Realtime status: ${socketStatusLabel}`}
            >
              {socketStatus === "connected" ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <WifiOff className="w-3 h-3" />
              )}
              <span>{socketStatusLabel}</span>
            </div>

            {/* Notifications */}
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-critical text-critical-foreground text-xs rounded-full flex items-center justify-center">
                3
              </span>
            </Button>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-primary font-semibold text-sm">
                      {userName[0]}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/profile">Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/settings">Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={handleSignOut}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
