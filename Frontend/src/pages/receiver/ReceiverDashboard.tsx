import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { RequestCard } from "@/components/dashboard/RequestCard";
import {
  Droplets,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  Search,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import {
  donorApi,
  requestApi,
  type ApiDonation,
  type ApiRequest,
} from "@/lib/api";
import { getAuthUser, getAuthUserRole } from "@/lib/auth";
import { onDonationCreated, onNewRequest } from "@/lib/socket";
import { useToast } from "@/hooks/use-toast";
import type { BloodGroup, RequestStatus, UrgencyLevel } from "@/types";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const isBloodGroup = (value: string): value is BloodGroup =>
  ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(value);

const mapUrgency = (value?: string): UrgencyLevel => {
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

const mapStatus = (value?: string): RequestStatus => {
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
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
};

const toDateLabel = (value?: string) => {
  if (!value) return "N/A";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const resolveRequestIdFromDonation = (donation: ApiDonation) => {
  if (!donation.requestId) return "";
  if (typeof donation.requestId === "string") return donation.requestId;
  return donation.requestId._id || "";
};

export default function ReceiverDashboard() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const authUser = getAuthUser();
  const role = getAuthUserRole();
  const userId =
    (typeof authUser?._id === "string" && authUser._id) ||
    (typeof authUser?.id === "string" && authUser.id) ||
    "";
  const userName =
    (typeof authUser?.fullName === "string" && authUser.fullName) ||
    (typeof authUser?.name === "string" && authUser.name) ||
    "Hospital Team";
  const userCity =
    typeof authUser?.["city"] === "string"
      ? authUser["city"].toLowerCase()
      : "";

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requests, setRequests] = useState<ApiRequest[]>([]);
  const [donations, setDonations] = useState<ApiDonation[]>([]);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
        setError(null);
      }

      try {
        const [requestPayload, donationPayload] = await Promise.all([
          requestApi.list(),
          donorApi.listDonations(),
        ]);

        const allRequests = requestPayload?.requests || [];
        const allDonations = donationPayload?.donations || [];

        const scopedRequests = allRequests.filter((request) => {
          if (role === "admin") return true;

          const requestUserId = request.requestedBy?._id || "";
          const requestCity = (request.city || "").toLowerCase();
          const requestHospital = (request.hospital || "").toLowerCase();
          const nameToken = userName.split(" ")[0]?.toLowerCase() || "";

          if (userId && requestUserId === userId) return true;
          if (
            role === "hospital" &&
            nameToken &&
            requestHospital.includes(nameToken)
          ) {
            return true;
          }
          if (userCity && requestCity === userCity) return true;

          return false;
        });

        setRequests(scopedRequests);
        setDonations(allDonations);
        setError(null);
      } catch (loadError: unknown) {
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Failed to load hospital dashboard data.";

        if (!silent) {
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
    [role, toast, userCity, userId, userName],
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const offNewRequest = onNewRequest(() => {
      void loadDashboard(true);
    });

    const offDonationCreated = onDonationCreated(() => {
      void loadDashboard(true);
    });

    return () => {
      offNewRequest();
      offDonationCreated();
    };
  }, [loadDashboard]);

  const donationCountByRequest = useMemo(() => {
    const map = new Map<string, number>();
    donations.forEach((donation) => {
      const requestId = resolveRequestIdFromDonation(donation);
      if (!requestId) return;
      map.set(requestId, (map.get(requestId) || 0) + 1);
    });
    return map;
  }, [donations]);

  const activeRequests = useMemo(
    () =>
      requests.filter((request) => {
        const status = mapStatus(request.status);
        return (
          status === "created" ||
          status === "pending" ||
          status === "matching" ||
          status === "accepted"
        );
      }),
    [requests],
  );

  const fulfilledRequests = useMemo(
    () =>
      requests.filter((request) => mapStatus(request.status) === "fulfilled"),
    [requests],
  );

  const criticalRequests = useMemo(
    () =>
      activeRequests.filter(
        (request) => mapUrgency(request.urgencyLevel) === "critical",
      ),
    [activeRequests],
  );

  const stats = [
    {
      title: "Active Requests",
      value: activeRequests.length,
      icon: Droplets,
      iconColor: "bg-primary/10 text-primary",
    },
    {
      title: "Pending Matches",
      value: activeRequests.filter(
        (request) => mapStatus(request.status) === "matching",
      ).length,
      icon: Clock,
      iconColor: "bg-warning/10 text-warning",
    },
    {
      title: "Fulfilled",
      value: fulfilledRequests.length,
      icon: CheckCircle,
      iconColor: "bg-success/10 text-success",
    },
    {
      title: "Critical Requests",
      value: criticalRequests.length,
      icon: AlertTriangle,
      iconColor: "bg-critical/10 text-critical",
    },
  ];

  const requestCards = useMemo(
    () =>
      activeRequests.slice(0, 6).map((request) => ({
        id: request._id,
        bloodGroup: isBloodGroup(request.bloodGroup || "")
          ? request.bloodGroup
          : "O+",
        unitsNeeded: Number(request.unitsRequired || 0),
        urgency: mapUrgency(request.urgencyLevel),
        status: mapStatus(request.status),
        hospital: request.hospital || "Partner Hospital",
        city: request.city || "Unknown city",
        postedTime: toRelativeTime(request.createdAt),
        matchedDonors: donationCountByRequest.get(request._id) || 0,
      })),
    [activeRequests, donationCountByRequest],
  );

  const recentFulfilled = useMemo(
    () =>
      fulfilledRequests.slice(0, 5).map((request) => ({
        id: request._id,
        bloodGroup: request.bloodGroup || "--",
        date: toDateLabel(request.createdAt),
        units: Number(request.unitsRequired || 0),
        donors: donationCountByRequest.get(request._id) || 0,
        hospital: request.hospital || "Partner Hospital",
      })),
    [donationCountByRequest, fulfilledRequests],
  );

  const campDemandZones = useMemo(() => {
    const zoneMap = new Map<
      string,
      {
        id: string;
        city: string;
        hospital: string;
        activeRequests: number;
        requiredUnits: number;
      }
    >();

    activeRequests.forEach((request) => {
      const city = request.city || "Unknown city";
      const hospital = request.hospital || "Partner Hospital";
      const key = `${city}::${hospital}`;

      const previous = zoneMap.get(key);
      if (previous) {
        previous.activeRequests += 1;
        previous.requiredUnits += Number(request.unitsRequired || 0);
      } else {
        zoneMap.set(key, {
          id: key,
          city,
          hospital,
          activeRequests: 1,
          requiredUnits: Number(request.unitsRequired || 0),
        });
      }
    });

    return Array.from(zoneMap.values())
      .sort((a, b) => b.requiredUnits - a.requiredUnits)
      .slice(0, 3);
  }, [activeRequests]);

  const layoutRole =
    role === "admin" ? "admin" : role === "hospital" ? "hospital" : "receiver";
  const dashboardTitle =
    role === "hospital"
      ? "Hospital & Blood Camps Dashboard"
      : "Blood Requests Dashboard";
  const dashboardSubtitle =
    role === "hospital"
      ? "Track active requests and camp demand across your network"
      : "Manage and track your blood requests";

  return (
    <DashboardLayout userRole={layoutRole} userName={userName}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {isLoading && (
          <motion.div
            variants={itemVariants}
            className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground"
          >
            Loading dashboard data...
          </motion.div>
        )}

        {error && (
          <motion.div
            variants={itemVariants}
            className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground"
          >
            {error}
          </motion.div>
        )}

        {/* Header */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              {dashboardTitle}
            </h1>
            <p className="text-muted-foreground">{dashboardSubtitle}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" asChild>
              <Link to="/dashboard/find-donors">
                <Search className="w-4 h-4 mr-2" />
                Find Donors
              </Link>
            </Button>
            <Button asChild>
              <Link to="/request-blood">
                <Plus className="w-4 h-4 mr-2" />
                New Request
              </Link>
            </Button>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </motion.div>

        {/* Active Requests */}
        <motion.div variants={itemVariants}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Droplets className="w-5 h-5 text-primary" />
              Active Requests
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/dashboard/requests">View All</Link>
            </Button>
          </div>
          {requestCards.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {requestCards.map((request) => (
                <RequestCard
                  key={request.id}
                  {...request}
                  onViewDetails={() => navigate("/dashboard/requests")}
                  onRespond={() => navigate("/dashboard/requests")}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
              No active requests found for your account right now.
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="card-dashboard">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Hospital & Camp Demand Zones
            </h2>
          </div>
          {campDemandZones.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-4">
              {campDemandZones.map((zone) => (
                <div
                  key={zone.id}
                  className="rounded-xl border border-border bg-background p-4"
                >
                  <p className="text-sm text-muted-foreground mb-1">
                    {zone.city}
                  </p>
                  <h3 className="font-semibold text-foreground mb-2">
                    {zone.hospital}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {zone.activeRequests} active requests · {zone.requiredUnits}{" "}
                    units required
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
              Camp demand zones will appear when active requests are available.
            </div>
          )}
        </motion.div>

        {/* Recently Fulfilled */}
        <motion.div variants={itemVariants} className="card-dashboard">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-success" />
              Recently Fulfilled
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Blood Group
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Date
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Units
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Donors Matched
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentFulfilled.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border/50 hover:bg-muted/50"
                  >
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                        {item.bloodGroup}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {item.date}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-foreground">
                      {item.units}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {item.donors}
                    </td>
                    <td className="py-3 px-4">
                      <span className="badge-fulfilled flex items-center gap-1 w-fit">
                        <CheckCircle className="w-3 h-3" />
                        Fulfilled
                      </span>
                    </td>
                  </tr>
                ))}
                {recentFulfilled.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 px-4 text-center text-sm text-muted-foreground"
                    >
                      No fulfilled requests yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Quick Tips */}
        <motion.div
          variants={itemVariants}
          className="card-dashboard bg-gradient-to-r from-primary/5 to-accent/5"
        >
          <h3 className="font-semibold text-foreground mb-3">
            Tips for Faster Matching
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              Provide accurate patient information for better donor matching
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              Set appropriate urgency levels to prioritize critical requests
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
              Keep your contact information updated for donor coordination
            </li>
          </ul>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
