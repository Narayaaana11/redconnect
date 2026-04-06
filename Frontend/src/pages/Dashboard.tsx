import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { BloodGroupChart } from "@/components/dashboard/BloodGroupChart";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { RequestCard } from "@/components/dashboard/RequestCard";
import {
  Droplets,
  Users,
  Calendar,
  Clock,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { dashboardApi, requestApi } from "@/lib/api";
import { getAuthUser, getAuthUserRole } from "@/lib/auth";
import { onDonationCreated, onRequestCreated } from "@/lib/socket";
import type { BloodGroup, RequestStatus, UrgencyLevel } from "@/types";

type DashboardOverview = {
  stats: {
    totalDonors: number;
    totalRequests: number;
    activeRequests: number;
    fulfilledRequests: number;
  };
  bloodGroupData: Array<{
    name: string;
    value: number;
  }>;
};

type RequestRecord = {
  _id: string;
  bloodGroup: string;
  unitsRequired: number;
  urgencyLevel: string;
  status: string;
  hospital: string;
  city?: string;
  createdAt?: string;
  matchedDonors?: unknown[];
};

type RequestListPayload = {
  requests: RequestRecord[];
};

type ActivityItem = {
  id: string;
  type: "donation" | "registration" | "request" | "fulfilled" | "urgent";
  title: string;
  description: string;
  time: string;
};

type UrgentRequestItem = {
  id: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  urgency: UrgencyLevel;
  status: RequestStatus;
  hospital: string;
  city: string;
  postedTime: string;
  matchedDonors: number;
};

const BLOOD_COLORS: Record<BloodGroup, string> = {
  "A+": "#ef4444",
  "A-": "#f87171",
  "B+": "#3b82f6",
  "B-": "#60a5fa",
  "AB+": "#a855f7",
  "AB-": "#c084fc",
  "O+": "#22c55e",
  "O-": "#4ade80",
};

const isBloodGroup = (value: string): value is BloodGroup =>
  ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(value);

const mapUrgency = (value: string): UrgencyLevel => {
  if (
    value === "critical" ||
    value === "high" ||
    value === "medium" ||
    value === "low" ||
    value === "normal"
  ) {
    return value;
  }
  return "medium";
};

const mapStatus = (value: string): RequestStatus => {
  if (
    value === "created" ||
    value === "pending" ||
    value === "matching" ||
    value === "accepted" ||
    value === "fulfilled" ||
    value === "expired" ||
    value === "cancelled"
  ) {
    return value;
  }
  return "pending";
};

const toRelativeTime = (isoDate?: string) => {
  if (!isoDate) return "just now";

  const now = Date.now();
  const value = new Date(isoDate).getTime();
  const diffMs = Math.max(0, now - value);
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes} min ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24)
    return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
};

export default function Dashboard() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const normalizedRole = getAuthUserRole();
  const userRole =
    normalizedRole === "hospital" ? "receiver" : normalizedRole || "receiver";
  const userName = authUser?.fullName || authUser?.name || "User";

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<DashboardOverview>({
    stats: {
      totalDonors: 0,
      totalRequests: 0,
      activeRequests: 0,
      fulfilledRequests: 0,
    },
    bloodGroupData: [],
  });
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);
  const [urgentRequests, setUrgentRequests] = useState<UrgentRequestItem[]>([]);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
        setError(null);
      }

      try {
        const [overviewPayload, requestsPayload] = await Promise.all([
          dashboardApi.getOverview() as Promise<DashboardOverview>,
          requestApi.list() as Promise<RequestListPayload>,
        ]);

        setOverview(overviewPayload);

        const requests = requestsPayload?.requests || [];

        const mappedUrgent = requests
          .filter(
            (req) => req.status !== "fulfilled" && req.status !== "cancelled",
          )
          .slice(0, 2)
          .map((req) => ({
            id: req._id,
            bloodGroup: isBloodGroup(req.bloodGroup) ? req.bloodGroup : "O+",
            unitsNeeded: Number(req.unitsRequired || 0),
            urgency: mapUrgency(req.urgencyLevel),
            status: mapStatus(req.status),
            hospital: req.hospital || "Unknown hospital",
            city: req.city || "Unknown city",
            postedTime: toRelativeTime(req.createdAt),
            matchedDonors: Array.isArray(req.matchedDonors)
              ? req.matchedDonors.length
              : 0,
          }));

        const mappedActivities = requests.slice(0, 5).map((req) => {
          const status = mapStatus(req.status);
          const urgency = mapUrgency(req.urgencyLevel);
          const type: ActivityItem["type"] =
            urgency === "critical"
              ? "urgent"
              : status === "fulfilled"
                ? "fulfilled"
                : "request";

          return {
            id: req._id,
            type,
            title:
              type === "urgent"
                ? "Critical Request"
                : type === "fulfilled"
                  ? "Request Fulfilled"
                  : "New Request",
            description: `${req.bloodGroup} blood ${type === "fulfilled" ? "fulfilled at" : "needed at"} ${req.hospital}`,
            time: toRelativeTime(req.createdAt),
          };
        });

        setUrgentRequests(mappedUrgent);
        setRecentActivities(mappedActivities);
      } catch (err: unknown) {
        if (!silent) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load dashboard data.";
          setError(message);
          toast({
            title: "Dashboard unavailable",
            description: message,
          });
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [toast],
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const offNewRequest = onRequestCreated(() => {
      void loadDashboard(true);
    });

    const offDonation = onDonationCreated(() => {
      void loadDashboard(true);
    });

    return () => {
      offNewRequest();
      offDonation();
    };
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const fulfillmentRate =
      overview.stats.totalRequests > 0
        ? Math.round(
            (overview.stats.fulfilledRequests / overview.stats.totalRequests) *
              100,
          )
        : 0;

    return [
      {
        title: "Total Donors",
        value: overview.stats.totalDonors,
        change: "Live from backend",
        changeType: "positive" as const,
        icon: Users,
        iconColor: "bg-info/10 text-info",
      },
      {
        title: "Active Requests",
        value: overview.stats.activeRequests,
        change: `${urgentRequests.filter((r) => r.urgency === "critical").length} critical`,
        changeType: "negative" as const,
        icon: AlertTriangle,
        iconColor: "bg-critical/10 text-critical",
      },
      {
        title: "Fulfilled Requests",
        value: overview.stats.fulfilledRequests,
        change: `${fulfillmentRate}% fulfillment rate`,
        changeType: "positive" as const,
        icon: Droplets,
        iconColor: "bg-primary/10 text-primary",
      },
      {
        title: "Total Requests",
        value: overview.stats.totalRequests,
        change: "All-time",
        changeType: "neutral" as const,
        icon: Clock,
        iconColor: "bg-success/10 text-success",
      },
    ];
  }, [overview.stats, urgentRequests]);

  const bloodGroupData = useMemo(
    () =>
      overview.bloodGroupData.map((entry) => ({
        name: entry.name,
        value: entry.value,
        color: isBloodGroup(entry.name) ? BLOOD_COLORS[entry.name] : "#94a3b8",
      })),
    [overview.bloodGroupData],
  );

  return (
    <DashboardLayout userRole={userRole} userName={userName}>
      {isLoading && (
        <div className="mb-6 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Loading dashboard data...
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            Welcome back! Here's what's happening today.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link to="/dashboard/lookup">Donor Lookup</Link>
          </Button>
          <Button asChild>
            <Link to="/dashboard/requests/new">New Request</Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            changeType={stat.changeType}
            icon={stat.icon}
            iconColor={stat.iconColor}
          />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        {/* Blood Group Distribution */}
        <div className="lg:col-span-1">
          <BloodGroupChart data={bloodGroupData} />
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2">
          <RecentActivity activities={recentActivities} />
        </div>
      </div>

      {/* Urgent Requests Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-critical" />
            <h2 className="text-lg font-semibold text-foreground">
              Urgent Requests
            </h2>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/dashboard/requests">View All</Link>
          </Button>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {urgentRequests.length > 0 ? (
            urgentRequests.map((request) => (
              <RequestCard
                key={request.id}
                {...request}
                onViewDetails={() => console.log("View details:", request.id)}
                onRespond={() => console.log("Respond:", request.id)}
              />
            ))
          ) : (
            <div className="md:col-span-2 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
              No active requests found.
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card-dashboard">
        <h2 className="text-lg font-semibold text-foreground mb-4">
          Quick Actions
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Button
            variant="outline"
            className="h-auto py-4 flex-col gap-2"
            asChild
          >
            <Link to="/dashboard/donors">
              <Users className="w-5 h-5" />
              <span>View All Donors</span>
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-4 flex-col gap-2"
            asChild
          >
            <Link to="/dashboard/camps">
              <Calendar className="w-5 h-5" />
              <span>Schedule Camp</span>
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-4 flex-col gap-2"
            asChild
          >
            <Link to="/dashboard/collaboration">
              <TrendingUp className="w-5 h-5" />
              <span>Collaboration</span>
            </Link>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-4 flex-col gap-2"
            asChild
          >
            <Link to="/dashboard/requests/new">
              <Droplets className="w-5 h-5" />
              <span>New Request</span>
            </Link>
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
