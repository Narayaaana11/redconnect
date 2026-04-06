import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { RequestCard } from "@/components/dashboard/RequestCard";
import {
  Plus,
  Filter,
  Search,
  Clock,
  CheckCircle,
  XCircle,
  Droplets,
  MapPin,
  User,
  Building2,
  Phone,
  CalendarClock,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link, useNavigate } from "react-router-dom";
import {
  donorApi,
  requestApi,
  type ApiDonation,
  type ApiRequest,
} from "@/lib/api";
import { getAuthUser, getAuthUserRole } from "@/lib/auth";
import { onDonationCreated, onRequestCreated } from "@/lib/socket";
import { useToast } from "@/hooks/use-toast";
import type { BloodGroup, RequestStatus, UrgencyLevel } from "@/types";

const REQUEST_PAGE_SIZE = 100;
const DONATION_PAGE_SIZE = 100;
const REQUESTS_VIEW_PAGE_SIZE_OPTIONS = [4, 8, 12, 20];

type RequestTabKey = "active" | "fulfilled" | "expired";
type RequestActionType = "respond" | "fulfilled" | "cancelled";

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
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

const toDateTimeLabel = (isoDate?: string) => {
  if (!isoDate) return "N/A";
  return new Date(isoDate).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatUrgencyLabel = (urgency: UrgencyLevel) => {
  if (urgency === "critical") return "Critical";
  if (urgency === "high") return "High Priority";
  if (urgency === "medium") return "Medium";
  return "Normal";
};

const formatStatusLabel = (status: RequestStatus) => {
  if (status === "pending") return "Pending";
  if (status === "matching") return "Matching";
  if (status === "fulfilled") return "Fulfilled";
  if (status === "cancelled") return "Cancelled";
  if (status === "expired") return "Expired";
  if (status === "accepted") return "Accepted";
  return "Created";
};

const getSafeString = (value: unknown, fallback = "N/A") => {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim();
  return normalized || fallback;
};

const getSafeNumber = (value: unknown, fallback = "N/A") => {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
};

const resolveRequestIdFromDonation = (donation: ApiDonation) => {
  if (!donation.requestId) return "";
  if (typeof donation.requestId === "string") return donation.requestId;
  return donation.requestId._id || "";
};

export default function BloodRequests() {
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
    typeof authUser?.city === "string" ? authUser.city.toLowerCase() : "";

  const [searchQuery, setSearchQuery] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [requests, setRequests] = useState<ApiRequest[]>([]);
  const [donations, setDonations] = useState<ApiDonation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RequestTabKey>("active");
  const [selectedRequest, setSelectedRequest] = useState<ApiRequest | null>(
    null,
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [requestsPerPage, setRequestsPerPage] = useState(8);
  const [tabPages, setTabPages] = useState<Record<RequestTabKey, number>>({
    active: 1,
    fulfilled: 1,
    expired: 1,
  });
  const [actionState, setActionState] = useState<{
    requestId: string;
    actionType: RequestActionType;
  } | null>(null);

  const loadRequestsData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }

      try {
        const fetchAllRequests = async () => {
          const allRequests: ApiRequest[] = [];
          let page = 1;
          let total = 0;

          do {
            const payload = await requestApi.list({
              page,
              limit: REQUEST_PAGE_SIZE,
            });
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
            const payload = await donorApi.listDonations({
              page,
              limit: DONATION_PAGE_SIZE,
            });
            const batch = payload.donations || [];
            allDonations.push(...batch);
            total = payload.meta?.total || allDonations.length;
            page += 1;
            if (batch.length === 0) break;
          } while (allDonations.length < total);

          return allDonations;
        };

        const [allRequests, allDonations] = await Promise.all([
          fetchAllRequests(),
          fetchAllDonations(),
        ]);

        setRequests(allRequests);
        setDonations(allDonations);
      } catch (error) {
        toast({
          title: "Could not load requests",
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
    void loadRequestsData();
  }, [loadRequestsData]);

  useEffect(() => {
    const offRequestCreated = onRequestCreated(() => {
      void loadRequestsData(true);
    });

    const offDonationCreated = onDonationCreated(() => {
      void loadRequestsData(true);
    });

    return () => {
      offRequestCreated();
      offDonationCreated();
    };
  }, [loadRequestsData]);

  const donationCountByRequest = useMemo(() => {
    const countMap = new Map<string, number>();
    donations.forEach((donation) => {
      const requestId = resolveRequestIdFromDonation(donation);
      if (!requestId) return;
      countMap.set(requestId, (countMap.get(requestId) || 0) + 1);
    });
    return countMap;
  }, [donations]);

  const scopedRequests = useMemo(() => {
    return requests.filter((request) => {
      if (role === "admin") return true;
      if (userId && request.requestedBy?._id === userId) return true;
      if (role === "hospital") {
        const hospital = (request.hospital || "").toLowerCase();
        const nameToken = userName.split(" ")[0]?.toLowerCase() || "";
        if (nameToken && hospital.includes(nameToken)) return true;
      }
      if (userCity && (request.city || "").toLowerCase() === userCity)
        return true;
      return role === "receiver";
    });
  }, [requests, role, userCity, userId, userName]);

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return scopedRequests.filter((request) => {
      if (
        urgencyFilter !== "all" &&
        mapUrgency(request.urgencyLevel) !== urgencyFilter
      )
        return false;
      if (!query) return true;
      return [
        request.bloodGroup,
        request.hospital,
        request.city,
        request.requestedBy?.name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [scopedRequests, searchQuery, urgencyFilter]);

  const requestsByTab = useMemo(
    () => ({
      active: filteredRequests.filter((request) =>
        ["created", "pending", "matching", "accepted"].includes(
          mapStatus(request.status),
        ),
      ),
      fulfilled: filteredRequests.filter(
        (request) => mapStatus(request.status) === "fulfilled",
      ),
      expired: filteredRequests.filter((request) =>
        ["expired", "cancelled"].includes(mapStatus(request.status)),
      ),
    }),
    [filteredRequests],
  );

  const totalPagesByTab = useMemo<Record<RequestTabKey, number>>(
    () => ({
      active: Math.max(
        1,
        Math.ceil(requestsByTab.active.length / requestsPerPage),
      ),
      fulfilled: Math.max(
        1,
        Math.ceil(requestsByTab.fulfilled.length / requestsPerPage),
      ),
      expired: Math.max(
        1,
        Math.ceil(requestsByTab.expired.length / requestsPerPage),
      ),
    }),
    [requestsByTab, requestsPerPage],
  );

  const paginatedRequestsByTab = useMemo(
    () =>
      (Object.keys(requestsByTab) as RequestTabKey[]).reduce(
        (acc, tab) => {
          const currentPage = tabPages[tab] || 1;
          const start = (currentPage - 1) * requestsPerPage;
          const end = start + requestsPerPage;
          acc[tab] = requestsByTab[tab].slice(start, end);
          return acc;
        },
        {
          active: [] as ApiRequest[],
          fulfilled: [] as ApiRequest[],
          expired: [] as ApiRequest[],
        },
      ),
    [requestsByTab, requestsPerPage, tabPages],
  );

  const paginationRangeByTab = useMemo(
    () =>
      (Object.keys(requestsByTab) as RequestTabKey[]).reduce(
        (acc, tab) => {
          const total = requestsByTab[tab].length;
          if (total === 0) {
            acc[tab] = { start: 0, end: 0 };
            return acc;
          }

          const currentPage = tabPages[tab] || 1;
          const start = (currentPage - 1) * requestsPerPage + 1;
          const end = Math.min(currentPage * requestsPerPage, total);
          acc[tab] = { start, end };
          return acc;
        },
        {
          active: { start: 0, end: 0 },
          fulfilled: { start: 0, end: 0 },
          expired: { start: 0, end: 0 },
        },
      ),
    [requestsByTab, requestsPerPage, tabPages],
  );

  useEffect(() => {
    setTabPages({ active: 1, fulfilled: 1, expired: 1 });
  }, [searchQuery, urgencyFilter, requestsPerPage]);

  useEffect(() => {
    setTabPages((previous) => ({
      active: Math.min(previous.active, totalPagesByTab.active),
      fulfilled: Math.min(previous.fulfilled, totalPagesByTab.fulfilled),
      expired: Math.min(previous.expired, totalPagesByTab.expired),
    }));
  }, [totalPagesByTab]);

  useEffect(() => {
    if (!selectedRequest) return;
    const refreshedRequest = requests.find(
      (request) => request._id === selectedRequest._id,
    );
    if (!refreshedRequest) {
      setSelectedRequest(null);
      setIsDetailsOpen(false);
      return;
    }
    setSelectedRequest(refreshedRequest);
  }, [requests, selectedRequest]);

  const isActionPending = useCallback(
    (requestId: string, actionType?: RequestActionType) => {
      if (!actionState || actionState.requestId !== requestId) return false;
      if (!actionType) return true;
      return actionState.actionType === actionType;
    },
    [actionState],
  );

  const updateStatus = useCallback(
    async (
      request: ApiRequest,
      status: "matching" | "fulfilled" | "cancelled",
      actionType: RequestActionType,
    ) => {
      setActionState({ requestId: request._id, actionType });
      try {
        await requestApi.updateStatus(request._id, status);

        const statusLabel =
          status === "matching"
            ? "matching"
            : status === "fulfilled"
              ? "fulfilled"
              : "cancelled";

        toast({
          title: "Request updated",
          description: `Request is now ${statusLabel}.`,
        });

        await loadRequestsData(true);
        return true;
      } catch (error) {
        toast({
          title: "Update failed",
          description:
            error instanceof Error ? error.message : "Please try again.",
        });
        return false;
      } finally {
        setActionState(null);
      }
    },
    [loadRequestsData, toast],
  );

  const handleRespond = useCallback(
    async (request: ApiRequest) => {
      const currentStatus = mapStatus(request.status);

      if (currentStatus === "matching") {
        navigate("/dashboard/find-donors");
        toast({
          title: "Continue donor matching",
          description:
            "This request is already in matching. Shortlist donors now.",
        });
        return;
      }

      if (currentStatus !== "pending") {
        toast({
          title: "Respond unavailable",
          description: "Only pending requests can be moved to matching.",
        });
        return;
      }

      const updated = await updateStatus(request, "matching", "respond");
      if (updated) {
        navigate("/dashboard/find-donors");
      }
    },
    [navigate, toast, updateStatus],
  );

  const openRequestDetails = useCallback((request: ApiRequest) => {
    setSelectedRequest(request);
    setIsDetailsOpen(true);
  }, []);

  const handleMarkFulfilled = useCallback(
    async (request: ApiRequest) => {
      await updateStatus(request, "fulfilled", "fulfilled");
    },
    [updateStatus],
  );

  const handleCancelRequest = useCallback(
    async (request: ApiRequest) => {
      await updateStatus(request, "cancelled", "cancelled");
    },
    [updateStatus],
  );

  const closeDetails = useCallback((open: boolean) => {
    setIsDetailsOpen(open);
    if (!open) {
      setSelectedRequest(null);
    }
  }, []);

  const layoutRole =
    role === "admin" ? "admin" : role === "hospital" ? "hospital" : "receiver";

  const selectedRequestStatus = selectedRequest
    ? mapStatus(selectedRequest.status)
    : null;

  const selectedRequestMatchedDonors = selectedRequest
    ? donationCountByRequest.get(selectedRequest._id) || 0
    : 0;

  return (
    <DashboardLayout userRole={layoutRole} userName={userName}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              Blood Requests
            </h1>
            <p className="text-muted-foreground">
              Manage live requests, monitor donor matches, and close requests
              cleanly.
            </p>
          </div>
          <Button asChild>
            <Link to="/request-blood">
              <Plus className="w-4 h-4 mr-2" />
              New Request
            </Link>
          </Button>
        </div>

        <div className="card-dashboard">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by blood group, city, hospital, or requester"
                className="pl-10"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
            <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
              <SelectTrigger className="w-full md:w-44">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Urgency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Urgency</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as RequestTabKey)}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="active" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Active ({requestsByTab.active.length})
            </TabsTrigger>
            <TabsTrigger value="fulfilled" className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Fulfilled ({requestsByTab.fulfilled.length})
            </TabsTrigger>
            <TabsTrigger value="expired" className="flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              Closed ({requestsByTab.expired.length})
            </TabsTrigger>
          </TabsList>

          {(["active", "fulfilled", "expired"] as const).map((tab) => (
            <TabsContent key={tab} value={tab} className="space-y-4">
              {isLoading ? (
                <div className="card-dashboard text-sm text-muted-foreground">
                  Loading requests...
                </div>
              ) : requestsByTab[tab].length === 0 ? (
                <div className="card-dashboard text-center py-12">
                  <Droplets className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium text-foreground mb-2">
                    No {tab} requests
                  </p>
                  <p className="text-muted-foreground">
                    {tab === "active"
                      ? "Create a request to start matching donors."
                      : `No ${tab} requests found.`}
                  </p>
                </div>
              ) : (
                <>
                  <div className="card-dashboard py-3 px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                      Showing {paginationRangeByTab[tab].start}-
                      {paginationRangeByTab[tab].end} of{" "}
                      {requestsByTab[tab].length} requests
                    </p>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Rows</span>
                      <Select
                        value={String(requestsPerPage)}
                        onValueChange={(value) =>
                          setRequestsPerPage(Number(value))
                        }
                      >
                        <SelectTrigger className="h-8 w-20">
                          <SelectValue placeholder="8" />
                        </SelectTrigger>
                        <SelectContent>
                          {REQUESTS_VIEW_PAGE_SIZE_OPTIONS.map((option) => (
                            <SelectItem key={option} value={String(option)}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {paginatedRequestsByTab[tab].map((request) => {
                      const currentStatus = mapStatus(request.status);
                      const requestBusy = isActionPending(request._id);

                      return (
                        <div key={request._id} className="space-y-3">
                          <RequestCard
                            id={request._id}
                            bloodGroup={
                              isBloodGroup(request.bloodGroup || "")
                                ? request.bloodGroup
                                : "O+"
                            }
                            unitsNeeded={Number(request.unitsRequired || 0)}
                            urgency={mapUrgency(request.urgencyLevel)}
                            status={currentStatus}
                            hospital={request.hospital || "Partner Hospital"}
                            city={request.city || "Unknown city"}
                            postedTime={toRelativeTime(request.createdAt)}
                            matchedDonors={
                              donationCountByRequest.get(request._id) || 0
                            }
                            onViewDetails={() => openRequestDetails(request)}
                            onRespond={() => void handleRespond(request)}
                            viewDetailsDisabled={requestBusy}
                            respondDisabled={requestBusy}
                            respondLabel={
                              isActionPending(request._id, "respond")
                                ? "Responding..."
                                : currentStatus === "matching"
                                  ? "Open Match"
                                  : "Respond"
                            }
                          />
                          {tab === "active" && (
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() =>
                                  void handleMarkFulfilled(request)
                                }
                                disabled={requestBusy}
                              >
                                {isActionPending(request._id, "fulfilled") ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Updating...
                                  </>
                                ) : (
                                  "Mark Fulfilled"
                                )}
                              </Button>
                              <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() =>
                                  void handleCancelRequest(request)
                                }
                                disabled={requestBusy}
                              >
                                {isActionPending(request._id, "cancelled") ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Updating...
                                  </>
                                ) : (
                                  "Cancel Request"
                                )}
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="card-dashboard py-3 px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                      Page {tabPages[tab]} of {totalPagesByTab[tab]}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setTabPages((previous) => ({
                            ...previous,
                            [tab]: Math.max(1, (previous[tab] || 1) - 1),
                          }))
                        }
                        disabled={tabPages[tab] <= 1}
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Prev
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setTabPages((previous) => ({
                            ...previous,
                            [tab]: Math.min(
                              totalPagesByTab[tab],
                              (previous[tab] || 1) + 1,
                            ),
                          }))
                        }
                        disabled={tabPages[tab] >= totalPagesByTab[tab]}
                      >
                        Next <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </TabsContent>
          ))}
        </Tabs>

        <Dialog open={isDetailsOpen} onOpenChange={closeDetails}>
          <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Request Details</DialogTitle>
              <DialogDescription>
                Review request metadata, contact fields, and donor matching
                progress.
              </DialogDescription>
            </DialogHeader>

            {selectedRequest && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Blood Group
                    </p>
                    <p className="font-semibold text-foreground">
                      {selectedRequest.bloodGroup || "N/A"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">Units</p>
                    <p className="font-semibold text-foreground">
                      {Number(selectedRequest.unitsRequired || 0)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Urgency
                    </p>
                    <p className="font-semibold text-foreground">
                      {formatUrgencyLabel(
                        mapUrgency(selectedRequest.urgencyLevel),
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">Status</p>
                    <p className="font-semibold text-foreground">
                      {formatStatusLabel(mapStatus(selectedRequest.status))}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm text-foreground">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    {selectedRequest.hospital || "Partner Hospital"}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {selectedRequest.city || "Unknown city"}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CalendarClock className="w-4 h-4" />
                    Created: {toDateTimeLabel(selectedRequest.createdAt)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="w-4 h-4" />
                    Requester: {selectedRequest.requestedBy?.name || "N/A"} (
                    {selectedRequest.requestedBy?.email || "No email"})
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Patient Name
                    </p>
                    <p className="text-sm text-foreground">
                      {getSafeString(selectedRequest.patientName)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Patient Age
                    </p>
                    <p className="text-sm text-foreground">
                      {getSafeNumber(selectedRequest.patientAge)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Patient Gender
                    </p>
                    <p className="text-sm text-foreground">
                      {getSafeString(selectedRequest.patientGender)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Matched Donors
                    </p>
                    <p className="text-sm text-foreground">
                      {selectedRequestMatchedDonors}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3 md:col-span-2">
                    <p className="text-xs text-muted-foreground mb-1">
                      Contact
                    </p>
                    <p className="text-sm text-foreground">
                      {getSafeString(selectedRequest.contactName)} ·{" "}
                      {getSafeString(selectedRequest.contactPhone)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3 md:col-span-2">
                    <p className="text-xs text-muted-foreground mb-1">Notes</p>
                    <p className="text-sm text-foreground">
                      {getSafeString(
                        selectedRequest.additionalNotes,
                        "No additional notes",
                      )}
                    </p>
                  </div>
                </div>

                {selectedRequestStatus &&
                  selectedRequestStatus !== "fulfilled" &&
                  selectedRequestStatus !== "cancelled" &&
                  selectedRequestStatus !== "expired" && (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        onClick={() => void handleRespond(selectedRequest)}
                        disabled={isActionPending(selectedRequest._id)}
                        className="flex-1"
                      >
                        {isActionPending(selectedRequest._id, "respond") ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Responding...
                          </>
                        ) : (
                          "Respond"
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          void handleMarkFulfilled(selectedRequest)
                        }
                        disabled={isActionPending(selectedRequest._id)}
                        className="flex-1"
                      >
                        Mark Fulfilled
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          void handleCancelRequest(selectedRequest)
                        }
                        disabled={isActionPending(selectedRequest._id)}
                        className="flex-1"
                      >
                        <Phone className="w-4 h-4 mr-2" />
                        Cancel Request
                      </Button>
                    </div>
                  )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
}
