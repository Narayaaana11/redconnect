import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  donorApi,
  requestApi,
  type ApiDonation,
  type ApiRequest,
} from "@/lib/api";
import { getAuthUser } from "@/lib/auth";
import { onNewRequest } from "@/lib/socket";
import {
  Droplets,
  Calendar,
  Clock,
  Heart,
  Award,
  MapPin,
  CheckCircle,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

const DONATION_GAP_DAYS = 90;

const toDateLabel = (value?: string) => {
  if (!value) return "Not available";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDaysSince = (value?: string) => {
  if (!value) return DONATION_GAP_DAYS;
  const timestamp = new Date(value).getTime();
  const now = Date.now();
  const days = Math.floor((now - timestamp) / (1000 * 60 * 60 * 24));
  return Math.max(0, days);
};

const resolveDonorId = (donation: ApiDonation) => {
  if (typeof donation.donorId === "string") return donation.donorId;
  return donation.donorId?._id || "";
};

const resolveDonationHospital = (donation: ApiDonation) => {
  if (!donation.requestId || typeof donation.requestId === "string") {
    return "Partner Hospital";
  }
  return donation.requestId.hospital || "Partner Hospital";
};

const resolveDonationDate = (donation: ApiDonation) =>
  donation.donationDate || donation.createdAt || "";

export default function DonorDashboard() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const userId =
    (typeof authUser?._id === "string" && authUser._id) ||
    (typeof authUser?.id === "string" && authUser.id) ||
    "";

  const userName =
    (typeof authUser?.fullName === "string" && authUser.fullName) ||
    (typeof authUser?.name === "string" && authUser.name) ||
    "Donor";

  const authBloodGroup =
    typeof authUser?.["bloodGroup"] === "string"
      ? authUser["bloodGroup"]
      : undefined;

  const availabilityStatus =
    typeof authUser?.["availabilityStatus"] === "string"
      ? authUser["availabilityStatus"]
      : "available";

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allDonations, setAllDonations] = useState<ApiDonation[]>([]);
  const [activeRequests, setActiveRequests] = useState<ApiRequest[]>([]);

  const loadDonorDashboard = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
        setError(null);
      }

      try {
        const [donationPayload, requestPayload] = await Promise.all([
          donorApi.listDonations(),
          requestApi.list(),
        ]);

        setAllDonations(donationPayload?.donations || []);

        const requests = requestPayload?.requests || [];
        setActiveRequests(
          requests.filter((request) => {
            const status = request.status || "pending";
            return (
              status === "created" ||
              status === "pending" ||
              status === "matching"
            );
          }),
        );
        setError(null);
      } catch (loadError: unknown) {
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Failed to load donor dashboard data.";

        if (!silent) {
          setError(message);
          toast({
            title: "Could not load donor dashboard",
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
    void loadDonorDashboard();
  }, [loadDonorDashboard]);

  useEffect(() => {
    const offNewRequest = onNewRequest(() => {
      void loadDonorDashboard(true);
    });

    return () => {
      offNewRequest();
    };
  }, [loadDonorDashboard]);

  const donations = useMemo(
    () =>
      allDonations
        .filter((donation) => {
          if (!userId) return true;
          return resolveDonorId(donation) === userId;
        })
        .sort((a, b) => {
          const first = new Date(resolveDonationDate(a)).getTime();
          const second = new Date(resolveDonationDate(b)).getTime();
          return second - first;
        }),
    [allDonations, userId],
  );

  const donationHistory = useMemo(
    () =>
      donations.slice(0, 4).map((donation) => ({
        id: donation._id,
        date: toDateLabel(resolveDonationDate(donation)),
        location: resolveDonationHospital(donation),
        units: 1,
        verified: (donation.status || "scheduled") !== "cancelled",
      })),
    [donations],
  );

  const upcomingCamps = useMemo(
    () =>
      activeRequests.slice(0, 3).map((request) => ({
        id: request._id,
        name: `${request.city || "Local"} Blood Support Camp`,
        date: toDateLabel(request.createdAt),
        location: request.hospital || "Partner Hospital",
        distance: "Local network",
      })),
    [activeRequests],
  );

  const lastDonationDate =
    donations.length > 0 ? resolveDonationDate(donations[0]) : "";
  const daysSinceDonation = getDaysSince(lastDonationDate);
  const daysUntilEligible = Math.max(0, DONATION_GAP_DAYS - daysSinceDonation);
  const eligibilityProgress = Math.min(
    100,
    Math.round((daysSinceDonation / DONATION_GAP_DAYS) * 100),
  );

  const totalDonations = donations.length;
  const livesImpacted = totalDonations * 3;
  const donorLevel =
    totalDonations >= 25
      ? "Platinum"
      : totalDonations >= 10
        ? "Gold"
        : totalDonations >= 5
          ? "Silver"
          : "Starter";

  const bloodGroup =
    authBloodGroup ||
    (typeof donations[0]?.donorId !== "string" &&
      donations[0]?.donorId?.bloodGroup) ||
    "--";

  const donorId = userId ? `RCD-${userId.slice(-6).toUpperCase()}` : "RCD-NEW";

  return (
    <DashboardLayout userRole="donor" userName={userName}>
      {isLoading && (
        <div className="mb-6 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Loading donor dashboard...
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground">
          {error}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-8">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground mb-2">
            Welcome, {userName}!
          </h1>
          <p className="text-muted-foreground mb-4">
            Thank you for being a lifesaver. Your donations have impacted{" "}
            {livesImpacted} lives.
          </p>
          <div className="flex items-center gap-4">
            <div className="blood-group-pill blood-a">{bloodGroup}</div>
            <div>
              <p className="text-sm text-muted-foreground">Donor ID</p>
              <p className="font-mono font-medium text-foreground">{donorId}</p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-2xl p-6 border border-border text-center">
          <div className="w-32 h-32 bg-muted rounded-xl mx-auto mb-3 flex items-center justify-center">
            <span className="text-xs text-muted-foreground">Live ID QR</span>
          </div>
          <p className="text-sm text-muted-foreground">Scan at blood camps</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
        <StatCard
          title="Total Donations"
          value={totalDonations}
          icon={Droplets}
          iconColor="bg-primary/10 text-primary"
        />
        <StatCard
          title="Lives Impacted"
          value={livesImpacted}
          icon={Heart}
          iconColor="bg-accent/10 text-accent"
        />
        <StatCard
          title="Days Until Eligible"
          value={daysUntilEligible > 0 ? daysUntilEligible : "Now!"}
          icon={Clock}
          iconColor={
            daysUntilEligible > 0
              ? "bg-warning/10 text-warning"
              : "bg-success/10 text-success"
          }
        />
        <StatCard
          title="Donor Level"
          value={donorLevel}
          icon={Award}
          iconColor="bg-warning/10 text-warning"
        />
      </div>

      <div className="card-dashboard mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Donation Eligibility
            </h2>
            <p className="text-sm text-muted-foreground">
              Last donation: {toDateLabel(lastDonationDate)}
            </p>
          </div>
          {daysUntilEligible <= 0 ? (
            <span className="badge-available flex items-center gap-1">
              <CheckCircle className="w-4 h-4" />
              Eligible Now
            </span>
          ) : (
            <span className="badge-unavailable flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {daysUntilEligible} days left
            </span>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Progress to eligibility
            </span>
            <span className="font-medium text-foreground">
              {eligibilityProgress}%
            </span>
          </div>
          <Progress value={eligibilityProgress} className="h-3" />
          <p className="text-xs text-muted-foreground">
            Blood donors must wait 90 days between donations for their safety
            and optimal blood quality.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="card-dashboard">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">
              Nearby Blood Camps
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/blood-camps">View All</Link>
            </Button>
          </div>
          <div className="space-y-4">
            {upcomingCamps.length > 0 ? (
              upcomingCamps.map((camp) => (
                <div key={camp.id} className="p-4 bg-muted/50 rounded-xl">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-foreground">{camp.name}</h3>
                    <span className="text-xs text-muted-foreground">
                      {camp.distance}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {camp.date}
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {camp.location}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="w-full">
                    Register Interest
                  </Button>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
                No active camps are available right now.
              </div>
            )}
          </div>
        </div>

        <div className="card-dashboard">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">
              Donation History
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/dashboard/donations">View All</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {donationHistory.length > 0 ? (
              donationHistory.map((donation, index) => (
                <div
                  key={donation.id}
                  className={`flex items-center justify-between py-3 ${
                    index < donationHistory.length - 1
                      ? "border-b border-border"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Droplets className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {donation.location}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {donation.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {donation.units} unit
                    </span>
                    {donation.verified && (
                      <CheckCircle className="w-4 h-4 text-success" />
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
                Your donation history will appear here after your first verified
                donation.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card-dashboard">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Availability Status
            </h2>
            <p className="text-sm text-muted-foreground">
              Control when you receive donation requests
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/dashboard/availability">
              Manage Settings
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </Button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <button
            className={`p-4 rounded-xl border-2 text-left ${
              availabilityStatus === "available"
                ? "bg-success/10 border-success"
                : "bg-muted border-transparent"
            }`}
          >
            <CheckCircle className="w-5 h-5 text-success mb-2" />
            <p className="font-medium text-foreground">Available</p>
            <p className="text-sm text-muted-foreground">
              Receive all requests
            </p>
          </button>
          <button className="p-4 rounded-xl bg-muted border-2 border-transparent text-left">
            <Clock className="w-5 h-5 text-muted-foreground mb-2" />
            <p className="font-medium text-foreground">
              Temporarily Unavailable
            </p>
            <p className="text-sm text-muted-foreground">Pause notifications</p>
          </button>
          <button className="p-4 rounded-xl bg-muted border-2 border-transparent text-left">
            <AlertCircle className="w-5 h-5 text-muted-foreground mb-2" />
            <p className="font-medium text-foreground">Emergency Only</p>
            <p className="text-sm text-muted-foreground">
              Critical requests only
            </p>
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
