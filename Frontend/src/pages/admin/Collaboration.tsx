import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  Building2,
  MapPin,
  Users,
  Droplets,
  ArrowRightLeft,
  Send,
  CheckCircle,
  Clock,
  AlertTriangle,
  Phone,
  Mail,
  ExternalLink,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  adminApi,
  donorApi,
  requestApi,
  type ApiDonation,
  type ApiRequest,
  type ApiUser,
} from "@/lib/api";
import { getAuthUser } from "@/lib/auth";
import { onDonationCreated, onRequestCreated } from "@/lib/socket";
import { useToast } from "@/hooks/use-toast";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const FETCH_PAGE_SIZE = 100;

type TransferUrgency = "normal" | "high" | "critical";
type TransferStatus =
  | "pending"
  | "accepted"
  | "in_transit"
  | "completed"
  | "cancelled";

interface Partner {
  id: string;
  name: string;
  city: string;
  distance: string;
  availableGroups: string[];
  lastActivity: string;
  status: "active" | "pending";
  email: string;
  phone: string;
}

interface TransferRequestView {
  id: string;
  requestId: string;
  from: string;
  to: string;
  bloodGroup: string;
  units: number;
  urgency: TransferUrgency;
  status: TransferStatus;
  date: string;
}

const toRelativeTime = (isoDate?: string) => {
  if (!isoDate) return "just now";
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

const mapUrgency = (value?: string): TransferUrgency => {
  if (value === "critical") return "critical";
  if (value === "high") return "high";
  return "normal";
};

const mapTransferStatus = (
  request: ApiRequest,
  donationCount: number,
): TransferStatus => {
  const status = request.status || "pending";

  if (status === "cancelled") return "cancelled";
  if (status === "fulfilled") return "completed";
  if (donationCount >= Number(request.unitsRequired || 0) && donationCount > 0)
    return "completed";
  if (status === "matching") return "in_transit";
  if (status === "accepted") return "accepted";

  return "pending";
};

const resolveRequestIdFromDonation = (donation: ApiDonation) => {
  if (!donation.requestId) return "";
  if (typeof donation.requestId === "string") return donation.requestId;
  return donation.requestId._id || "";
};

const formatUrgencyClass = (urgency: TransferUrgency) => {
  if (urgency === "critical") return "text-critical";
  if (urgency === "high") return "text-warning";
  return "text-muted-foreground";
};

export default function Collaboration() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const currentOrg =
    (typeof authUser?.name === "string" && authUser.name) ||
    (typeof authUser?.fullName === "string" && authUser.fullName) ||
    "Current Hospital";
  const currentPhone =
    typeof authUser?.phone === "string" ? authUser.phone : "";

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [requests, setRequests] = useState<ApiRequest[]>([]);
  const [donations, setDonations] = useState<ApiDonation[]>([]);
  const [donors, setDonors] = useState<ApiUser[]>([]);
  const [formState, setFormState] = useState({
    partnerId: "",
    bloodGroup: "",
    units: "1",
    urgency: "normal" as TransferUrgency,
    notes: "",
  });

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }

      try {
        const fetchAllUsers = async () => {
          const allUsers: ApiUser[] = [];
          let page = 1;
          let total = 0;

          do {
            const payload = await adminApi.listUsers(page, FETCH_PAGE_SIZE);
            const batch = payload.users || [];
            allUsers.push(...batch);
            total = payload.meta?.total || allUsers.length;
            page += 1;
            if (batch.length === 0) break;
          } while (allUsers.length < total);

          return allUsers;
        };

        const fetchAllRequests = async () => {
          const allRequests: ApiRequest[] = [];
          let page = 1;
          let total = 0;

          do {
            const payload = await adminApi.listRequests(page, FETCH_PAGE_SIZE);
            const batch = payload.requests || [];
            allRequests.push(...batch);
            total = payload.meta?.total || allRequests.length;
            page += 1;
            if (batch.length === 0) break;
          } while (allRequests.length < total);

          return allRequests;
        };

        const fetchAllDonations = async () => {
          const allDonations: ApiDonation[] = [];
          let page = 1;
          let total = 0;

          do {
            const payload = await adminApi.listDonations(page, FETCH_PAGE_SIZE);
            const batch = payload.donations || [];
            allDonations.push(...batch);
            total = payload.meta?.total || allDonations.length;
            page += 1;
            if (batch.length === 0) break;
          } while (allDonations.length < total);

          return allDonations;
        };

        const fetchAllDonors = async () => {
          const allDonors: ApiUser[] = [];
          let page = 1;
          let total = 0;

          do {
            const payload = await donorApi.list({
              page,
              limit: FETCH_PAGE_SIZE,
            });
            const batch = payload.donors || [];
            allDonors.push(...batch);
            total = payload.meta?.total || allDonors.length;
            page += 1;
            if (batch.length === 0) break;
          } while (allDonors.length < total);

          return allDonors;
        };

        const [allUsers, allRequests, allDonations, allDonors] =
          await Promise.all([
            fetchAllUsers(),
            fetchAllRequests(),
            fetchAllDonations(),
            fetchAllDonors(),
          ]);

        setUsers(allUsers);
        setRequests(allRequests);
        setDonations(allDonations);
        setDonors(allDonors);
      } catch (error: unknown) {
        toast({
          title: "Could not load collaboration data",
          description:
            error instanceof Error ? error.message : "Please try again.",
        });
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [toast],
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const offNewRequest = onRequestCreated(() => {
      void loadData(true);
    });

    const offDonationCreated = onDonationCreated(() => {
      void loadData(true);
    });

    return () => {
      offNewRequest();
      offDonationCreated();
    };
  }, [loadData]);

  const donationCountByRequest = useMemo(() => {
    const counts = new Map<string, number>();

    donations.forEach((donation) => {
      const requestId = resolveRequestIdFromDonation(donation);
      if (!requestId) return;
      counts.set(requestId, (counts.get(requestId) || 0) + 1);
    });

    return counts;
  }, [donations]);

  const partners = useMemo<Partner[]>(() => {
    const donorsByCity = new Map<string, Map<string, number>>();
    donors.forEach((donor) => {
      const city = typeof donor.city === "string" ? donor.city.trim() : "";
      const bloodGroup =
        typeof donor.bloodGroup === "string" ? donor.bloodGroup.trim() : "";
      if (!city || !bloodGroup) return;

      if (!donorsByCity.has(city.toLowerCase())) {
        donorsByCity.set(city.toLowerCase(), new Map());
      }

      const cityMap = donorsByCity.get(city.toLowerCase());
      if (!cityMap) return;
      cityMap.set(bloodGroup, (cityMap.get(bloodGroup) || 0) + 1);
    });

    return users
      .filter((user) => user.role === "hospital" || user.role === "receiver")
      .map((user) => {
        const city = user.city || "Unknown city";
        const cityKey = city.toLowerCase();

        const relatedRequestTimes = requests
          .filter(
            (request) =>
              (request.hospital || "").toLowerCase() ===
              (user.name || "").toLowerCase(),
          )
          .map((request) => new Date(request.createdAt || 0).getTime())
          .filter(Number.isFinite);

        const latestActivityMs =
          relatedRequestTimes.length > 0 ? Math.max(...relatedRequestTimes) : 0;
        const daysSinceActivity = latestActivityMs
          ? Math.floor((Date.now() - latestActivityMs) / (1000 * 60 * 60 * 24))
          : 999;
        const partnerStatus: Partner["status"] =
          daysSinceActivity <= 7 ? "active" : "pending";

        const cityBloodMap = donorsByCity.get(cityKey);
        const availableGroups = cityBloodMap
          ? [...cityBloodMap.entries()]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4)
              .map(([group]) => group)
          : [];

        return {
          id: user._id,
          name: user.name || "Partner Hospital",
          city,
          distance:
            city.toLowerCase() === String(authUser?.city || "").toLowerCase()
              ? "Local network"
              : "Regional network",
          availableGroups:
            availableGroups.length > 0 ? availableGroups : ["Network pool"],
          lastActivity: latestActivityMs
            ? toRelativeTime(new Date(latestActivityMs).toISOString())
            : "No recent activity",
          status: partnerStatus,
          email: user.email || "No email",
          phone: typeof user.phone === "string" ? user.phone : "No phone",
        };
      })
      .sort((a, b) => {
        if (a.status === b.status) return a.name.localeCompare(b.name);
        return a.status === "active" ? -1 : 1;
      });
  }, [authUser?.city, donors, requests, users]);

  const transferRows = useMemo<TransferRequestView[]>(() => {
    return requests
      .slice()
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      )
      .map((request) => {
        const requestId = request._id;
        const donationCount = donationCountByRequest.get(requestId) || 0;
        return {
          id: requestId,
          requestId,
          from: request.requestedBy?.name || "Network Donor Pool",
          to: request.hospital || "Partner Hospital",
          bloodGroup: request.bloodGroup || "--",
          units: Number(request.unitsRequired || 0),
          urgency: mapUrgency(request.urgencyLevel),
          status: mapTransferStatus(request, donationCount),
          date: toRelativeTime(request.createdAt),
        };
      });
  }, [donationCountByRequest, requests]);

  const activeTransfers = useMemo(
    () =>
      transferRows
        .filter(
          (transfer) =>
            transfer.status !== "completed" && transfer.status !== "cancelled",
        )
        .slice(0, 6),
    [transferRows],
  );

  const summary = useMemo(() => {
    const completed = transferRows.filter(
      (transfer) => transfer.status === "completed",
    ).length;
    const critical = transferRows.filter(
      (transfer) =>
        transfer.urgency === "critical" && transfer.status !== "completed",
    ).length;

    return {
      partners: partners.length,
      activeTransfers: activeTransfers.length,
      completed,
      critical,
    };
  }, [activeTransfers.length, partners.length, transferRows]);

  const getStatusBadge = (status: TransferStatus) => {
    if (status === "pending") {
      return (
        <span className="badge-pending">
          <Clock className="w-3 h-3" /> Pending
        </span>
      );
    }

    if (status === "accepted") {
      return (
        <span className="badge-available">
          <CheckCircle className="w-3 h-3" /> Accepted
        </span>
      );
    }

    if (status === "in_transit") {
      return (
        <span className="badge-matching">
          <ArrowRightLeft className="w-3 h-3" /> In Transit
        </span>
      );
    }

    if (status === "cancelled") {
      return (
        <span className="badge-unavailable">
          <AlertTriangle className="w-3 h-3" /> Cancelled
        </span>
      );
    }

    return (
      <span className="badge-fulfilled">
        <CheckCircle className="w-3 h-3" /> Completed
      </span>
    );
  };

  const handleCreateTransfer = useCallback(async () => {
    const partner = partners.find((item) => item.id === formState.partnerId);
    const units = Number(formState.units);

    if (
      !partner ||
      !formState.bloodGroup ||
      !Number.isInteger(units) ||
      units < 1
    ) {
      toast({
        title: "Incomplete transfer details",
        description: "Select a partner, blood group, and valid unit count.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await requestApi.create({
        patientName: "Inter-hospital transfer",
        bloodGroup: formState.bloodGroup,
        unitsRequired: units,
        urgencyLevel:
          formState.urgency === "normal" ? "medium" : formState.urgency,
        hospital: partner.name,
        hospitalAddress: `${partner.city} partner center`,
        city: partner.city,
        contactName: currentOrg,
        contactPhone: currentPhone || "Not provided",
        additionalNotes:
          formState.notes || `Transfer request initiated by ${currentOrg}`,
      });

      toast({
        title: "Transfer request created",
        description: `Request sent to ${partner.name} for ${units} unit${units === 1 ? "" : "s"} of ${formState.bloodGroup}.`,
      });

      setDialogOpen(false);
      setFormState({
        partnerId: "",
        bloodGroup: "",
        units: "1",
        urgency: "normal",
        notes: "",
      });
      await loadData(true);
    } catch (error: unknown) {
      toast({
        title: "Could not create transfer",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [currentOrg, currentPhone, formState, loadData, partners, toast]);

  return (
    <DashboardLayout userRole="admin" userName={currentOrg}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <motion.div
          variants={itemVariants}
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              Collaboration Hub
            </h1>
            <p className="text-muted-foreground">
              Coordinate requests and transfers with your partner network in
              realtime.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => void loadData()}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              {isLoading ? "Refreshing..." : "Refresh"}
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Send className="w-4 h-4 mr-2" />
                  Request Transfer
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create Inter-Hospital Request</DialogTitle>
                  <DialogDescription>
                    Submit a live transfer request to a partner organization.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label>Partner Organization</Label>
                    <Select
                      value={formState.partnerId}
                      onValueChange={(value) =>
                        setFormState((prev) => ({ ...prev, partnerId: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select partner" />
                      </SelectTrigger>
                      <SelectContent>
                        {partners.length === 0 ? (
                          <SelectItem value="none" disabled>
                            No partners found
                          </SelectItem>
                        ) : (
                          partners.map((partner) => (
                            <SelectItem key={partner.id} value={partner.id}>
                              {partner.name} ({partner.city})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Blood Group</Label>
                      <Select
                        value={formState.bloodGroup}
                        onValueChange={(value) =>
                          setFormState((prev) => ({
                            ...prev,
                            bloodGroup: value,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {BLOOD_GROUPS.map((group) => (
                            <SelectItem key={group} value={group}>
                              {group}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Units Needed</Label>
                      <Input
                        type="number"
                        min="1"
                        value={formState.units}
                        onChange={(event) =>
                          setFormState((prev) => ({
                            ...prev,
                            units: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Urgency</Label>
                    <Select
                      value={formState.urgency}
                      onValueChange={(value: TransferUrgency) =>
                        setFormState((prev) => ({ ...prev, urgency: value }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select urgency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Additional Notes</Label>
                    <Textarea
                      placeholder="Include patient context or transfer notes"
                      value={formState.notes}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          notes: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleCreateTransfer}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    {isSubmitting ? "Submitting..." : "Submit Request"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="card-dashboard text-center">
            <Users className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {summary.partners}
            </p>
            <p className="text-sm text-muted-foreground">Partner Orgs</p>
          </div>
          <div className="card-dashboard text-center">
            <ArrowRightLeft className="w-8 h-8 text-info mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {summary.activeTransfers}
            </p>
            <p className="text-sm text-muted-foreground">Active Transfers</p>
          </div>
          <div className="card-dashboard text-center">
            <CheckCircle className="w-8 h-8 text-success mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {summary.completed}
            </p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
          <div className="card-dashboard text-center">
            <AlertTriangle className="w-8 h-8 text-critical mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {summary.critical}
            </p>
            <p className="text-sm text-muted-foreground">Critical Active</p>
          </div>
        </motion.div>

        <motion.div variants={itemVariants}>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-primary" />
            Active Transfers
          </h2>
          {isLoading ? (
            <div className="card-dashboard text-sm text-muted-foreground">
              Loading collaboration activity...
            </div>
          ) : activeTransfers.length === 0 ? (
            <div className="card-dashboard text-sm text-muted-foreground">
              No active transfers right now.
            </div>
          ) : (
            <div className="space-y-4">
              {activeTransfers.map((transfer) => (
                <div
                  key={transfer.id}
                  className={`card-dashboard ${transfer.urgency === "critical" ? "border-critical/30 bg-critical/5" : ""}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          transfer.urgency === "critical"
                            ? "bg-critical/10"
                            : "bg-primary/10"
                        }`}
                      >
                        <Droplets
                          className={`w-6 h-6 ${
                            transfer.urgency === "critical"
                              ? "text-critical"
                              : "text-primary"
                          }`}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-semibold text-foreground">
                            {transfer.bloodGroup}
                          </span>
                          <span className="text-muted-foreground">
                            x{transfer.units} units
                          </span>
                          {getStatusBadge(transfer.status)}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>{transfer.from}</span>
                          <ArrowRightLeft className="w-4 h-4" />
                          <span>{transfer.to}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-medium ${formatUrgencyClass(transfer.urgency)}`}
                      >
                        {transfer.urgency.charAt(0).toUpperCase() +
                          transfer.urgency.slice(1)}{" "}
                        Priority
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {transfer.date}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants}>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Partner Network
          </h2>
          {partners.length === 0 ? (
            <div className="card-dashboard text-sm text-muted-foreground">
              No partner organizations available yet.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {partners.map((partner) => (
                <motion.div
                  key={partner.id}
                  className="card-dashboard hover:shadow-md transition-shadow"
                  whileHover={{ scale: 1.01 }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {partner.name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">
                            Partner
                          </span>
                          {partner.status === "pending" && (
                            <span className="text-xs text-warning">
                              Low recent activity
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" asChild>
                      <a href={`mailto:${partner.email}`}>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </Button>
                  </div>

                  <div className="space-y-2 text-sm mb-4">
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      {partner.city} · {partner.distance}
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      Active {partner.lastActivity}
                    </p>
                  </div>

                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground mb-2">
                      Available Blood Groups
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {partner.availableGroups.map((group) => (
                        <span
                          key={group}
                          className="text-xs px-2 py-1 bg-muted rounded-full font-medium"
                        >
                          {group}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      disabled={partner.phone === "No phone"}
                      onClick={() => {
                        if (partner.phone === "No phone") return;
                        window.location.href = `tel:${partner.phone}`;
                      }}
                    >
                      <Phone className="w-4 h-4 mr-1" />
                      Call
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      disabled={partner.email === "No email"}
                      onClick={() => {
                        if (partner.email === "No email") return;
                        window.location.href = `mailto:${partner.email}`;
                      }}
                    >
                      <Mail className="w-4 h-4 mr-1" />
                      Email
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants} className="card-dashboard">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Recent Transfer History
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Blood Group
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    From
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    To
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Units
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Date
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {transferRows.slice(0, 20).map((transfer) => (
                  <tr
                    key={transfer.id}
                    className="border-b border-border/50 hover:bg-muted/50"
                  >
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                        {transfer.bloodGroup}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {transfer.from}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {transfer.to}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-foreground">
                      {transfer.units}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {transfer.date}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(transfer.status)}
                    </td>
                  </tr>
                ))}
                {transferRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No transfer records available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
