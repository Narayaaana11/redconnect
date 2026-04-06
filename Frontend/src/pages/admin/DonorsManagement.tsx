import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  Search,
  Filter,
  Download,
  Mail,
  CheckCircle,
  Clock,
  AlertCircle,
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
import { adminApi, donorApi, type ApiDonation, type ApiUser } from "@/lib/api";
import { onDonationCreated, onRequestCreated } from "@/lib/socket";
import { useToast } from "@/hooks/use-toast";

const DONATION_GAP_DAYS = 90;
const DAY_IN_MS = 1000 * 60 * 60 * 24;
const PAGE_SIZE = 100;
const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

type DonorEligibility = "eligible" | "soon" | "not_eligible";

type DonorRow = ApiUser & {
  totalDonations: number;
  daysSince: number;
  eligibility: DonorEligibility;
};

const resolveDonorId = (donation: ApiDonation) =>
  typeof donation.donorId === "string"
    ? donation.donorId
    : donation.donorId?._id || "";

const parseDateToMs = (value?: string) => {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};

const formatAvailabilityLabel = (status?: string) => {
  if (!status) return "Available";
  return status
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const escapeCsvCell = (value: string | number) => {
  const normalized = String(value ?? "").replace(/"/g, '""');
  return `"${normalized}"`;
};

const downloadCsvFile = (fileName: string, content: string) => {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const renderEligibilityBadge = (eligibility: DonorEligibility) => {
  if (eligibility === "eligible") {
    return (
      <span className="badge-available">
        <CheckCircle className="w-3 h-3" /> Eligible
      </span>
    );
  }

  if (eligibility === "soon") {
    return (
      <span className="badge-pending">
        <Clock className="w-3 h-3" /> Soon
      </span>
    );
  }

  return (
    <span className="badge-unavailable">
      <AlertCircle className="w-3 h-3" /> Cooling down
    </span>
  );
};

export default function DonorsManagement() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [bloodGroupFilter, setBloodGroupFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [donors, setDonors] = useState<ApiUser[]>([]);
  const [donations, setDonations] = useState<ApiDonation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSendingReminder, setIsSendingReminder] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadDonorManagementData = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchAllDonors = async () => {
        const allDonors: ApiUser[] = [];
        let page = 1;
        let total = 0;

        do {
          const payload = await donorApi.list({ page, limit: PAGE_SIZE });
          const batch = payload.donors || [];
          allDonors.push(...batch);
          total = payload.meta?.total || allDonors.length;
          page += 1;
          if (batch.length === 0) break;
        } while (allDonors.length < total);

        return allDonors;
      };

      const fetchAllDonations = async () => {
        const allDonations: ApiDonation[] = [];
        let page = 1;
        let total = 0;

        do {
          const payload = await adminApi.listDonations(page, PAGE_SIZE);
          const batch = payload.donations || [];
          allDonations.push(...batch);
          total = payload.meta?.total || allDonations.length;
          page += 1;
          if (batch.length === 0) break;
        } while (allDonations.length < total);

        return allDonations;
      };

      const [allDonors, allDonations] = await Promise.all([
        fetchAllDonors(),
        fetchAllDonations(),
      ]);
      setDonors(allDonors);
      setDonations(allDonations);
    } catch (error) {
      toast({
        title: "Could not load donors",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDonorManagementData();
  }, [loadDonorManagementData]);

  useEffect(() => {
    const offDonation = onDonationCreated(() => {
      void loadDonorManagementData();
    });

    const offRequest = onRequestCreated(() => {
      void loadDonorManagementData();
    });

    return () => {
      offDonation();
      offRequest();
    };
  }, [loadDonorManagementData]);

  const donationStats = useMemo(() => {
    const stats = new Map<
      string,
      { totalDonations: number; latestDonationMs: number | null }
    >();

    donations.forEach((donation) => {
      const donorId = resolveDonorId(donation);
      if (!donorId) return;

      const existing = stats.get(donorId) || {
        totalDonations: 0,
        latestDonationMs: null,
      };
      const donationTimestamp = parseDateToMs(
        donation.donationDate || donation.createdAt,
      );

      if (donationTimestamp !== null) {
        const latestDonationMs =
          existing.latestDonationMs === null
            ? donationTimestamp
            : Math.max(existing.latestDonationMs, donationTimestamp);
        existing.latestDonationMs = latestDonationMs;
      }

      existing.totalDonations += 1;
      stats.set(donorId, existing);
    });

    return stats;
  }, [donations]);

  const donorRows = useMemo<DonorRow[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = Date.now();

    return donors
      .map((donor) => {
        const donorStats = donationStats.get(donor._id);
        const daysSince =
          donorStats?.latestDonationMs !== null &&
          donorStats?.latestDonationMs !== undefined
            ? Math.max(
                0,
                Math.floor((now - donorStats.latestDonationMs) / DAY_IN_MS),
              )
            : DONATION_GAP_DAYS;
        const eligibility: DonorEligibility =
          daysSince >= DONATION_GAP_DAYS
            ? "eligible"
            : daysSince >= 60
              ? "soon"
              : "not_eligible";

        return {
          ...donor,
          totalDonations: donorStats?.totalDonations || 0,
          daysSince,
          eligibility,
        };
      })
      .filter((donor) => {
        if (bloodGroupFilter !== "all" && donor.bloodGroup !== bloodGroupFilter)
          return false;
        if (
          availabilityFilter !== "all" &&
          donor.availabilityStatus !== availabilityFilter
        )
          return false;
        if (!query) return true;
        return [donor.name, donor.email, donor.city, donor.bloodGroup]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      });
  }, [
    availabilityFilter,
    bloodGroupFilter,
    donationStats,
    donors,
    searchQuery,
  ]);

  const eligibleReminderCount = useMemo(
    () => donorRows.filter((donor) => donor.eligibility === "eligible").length,
    [donorRows],
  );

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(donorRows.length / pageSize)),
    [donorRows.length, pageSize],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, bloodGroupFilter, availabilityFilter, pageSize]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return donorRows.slice(start, start + pageSize);
  }, [currentPage, donorRows, pageSize]);

  const paginationSummary = useMemo(() => {
    if (donorRows.length === 0) {
      return { start: 0, end: 0 };
    }

    const start = (currentPage - 1) * pageSize + 1;
    const end = Math.min(currentPage * pageSize, donorRows.length);
    return { start, end };
  }, [currentPage, donorRows.length, pageSize]);

  const handleExport = useCallback(() => {
    if (donorRows.length === 0) {
      toast({
        title: "Nothing to export",
        description: "No donors match the current filters.",
      });
      return;
    }

    setIsExporting(true);

    try {
      const header = [
        "Name",
        "Email",
        "City",
        "Blood Group",
        "Eligibility",
        "Availability",
        "Donations",
      ];
      const rows = donorRows.map((donor) => {
        const eligibilityLabel =
          donor.eligibility === "eligible"
            ? "Eligible"
            : donor.eligibility === "soon"
              ? "Soon"
              : "Cooling down";

        return [
          donor.name || "Unnamed donor",
          donor.email || "",
          donor.city || "",
          donor.bloodGroup || "",
          eligibilityLabel,
          formatAvailabilityLabel(donor.availabilityStatus),
          donor.totalDonations,
        ]
          .map((value) => escapeCsvCell(value))
          .join(",");
      });

      const csv = [
        header.map((value) => escapeCsvCell(value)).join(","),
        ...rows,
      ].join("\n");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      downloadCsvFile(`donors-export-${timestamp}.csv`, csv);

      toast({
        title: "Export completed",
        description: `${donorRows.length} donor records downloaded.`,
      });
    } finally {
      setIsExporting(false);
    }
  }, [donorRows, toast]);

  const handleSendReminder = useCallback(async () => {
    const donorIds = donorRows
      .map((donor) => donor._id)
      .filter((id): id is string => Boolean(id));

    if (donorIds.length === 0) {
      toast({
        title: "No donors selected",
        description: "Apply different filters and try again.",
      });
      return;
    }

    setIsSendingReminder(true);

    try {
      const result = await adminApi.sendDonorReminders({
        donorIds,
        bloodGroup: bloodGroupFilter !== "all" ? bloodGroupFilter : undefined,
        availabilityStatus:
          availabilityFilter !== "all" ? availabilityFilter : undefined,
        search: searchQuery.trim() || undefined,
        onlyEligible: true,
      });

      const summary = [
        `Matched: ${result.matchedDonors}`,
        `Processed: ${result.processedDonors}`,
        `Emails sent: ${result.emailSent}`,
        `In-app reminders: ${result.notificationsCreated}`,
      ];

      if (result.skippedCooldown > 0) {
        summary.push(`Cooling down skipped: ${result.skippedCooldown}`);
      }

      if (result.skippedNoEmail > 0) {
        summary.push(`No email: ${result.skippedNoEmail}`);
      }

      if (result.emailFailed > 0) {
        summary.push(`Email failed: ${result.emailFailed}`);
      }

      toast({
        title: result.message || "Reminder dispatch completed",
        description: summary.join(" • "),
      });
    } catch (error) {
      toast({
        title: "Could not send reminders",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsSendingReminder(false);
    }
  }, [availabilityFilter, bloodGroupFilter, donorRows, searchQuery, toast]);

  return (
    <DashboardLayout userRole="camp_admin" userName="City Hospital Admin">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              Donors Management
            </h1>
            <p className="text-muted-foreground">
              Review live donor readiness, availability, and activity.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={isExporting || donorRows.length === 0}
              className="w-full sm:w-auto"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              {isExporting ? "Exporting..." : "Export"}
            </Button>
            <Button
              variant="outline"
              onClick={handleSendReminder}
              disabled={isSendingReminder || donorRows.length === 0}
              className="w-full sm:w-auto"
            >
              {isSendingReminder ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Mail className="w-4 h-4 mr-2" />
              )}
              {isSendingReminder
                ? "Sending..."
                : `Send Reminder${eligibleReminderCount > 0 ? ` (${eligibleReminderCount})` : ""}`}
            </Button>
          </div>
        </div>

        <div className="card-dashboard">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by donor name, email, city, or blood group"
                className="pl-10"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
            <Select
              value={bloodGroupFilter}
              onValueChange={setBloodGroupFilter}
            >
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Blood Group" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Groups</SelectItem>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                  (group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
            <Select
              value={availabilityFilter}
              onValueChange={setAvailabilityFilter}
            >
              <SelectTrigger className="w-full md:w-44">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="emergency_only">Emergency Only</SelectItem>
                <SelectItem value="temporarily_unavailable">
                  Temporarily Unavailable
                </SelectItem>
                <SelectItem value="unavailable">Unavailable</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="card-dashboard overflow-hidden p-0">
          <div className="px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {isLoading
                ? "Loading donors..."
                : donorRows.length === 0
                  ? "No donors to display"
                  : `Showing ${paginationSummary.start}-${paginationSummary.end} of ${donorRows.length} donors`}
            </p>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Rows</span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => setPageSize(Number(value))}
              >
                <SelectTrigger className="h-8 w-20">
                  <SelectValue placeholder="10" />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={String(option)}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="md:hidden p-4 space-y-3">
            {isLoading ? (
              <div className="rounded-xl border border-border p-6 text-center text-sm text-muted-foreground">
                Loading donor data...
              </div>
            ) : donorRows.length === 0 ? (
              <div className="rounded-xl border border-border p-6 text-center text-sm text-muted-foreground">
                No donors match the selected search and filters.
              </div>
            ) : (
              paginatedRows.map((donor) => (
                <article
                  key={donor._id}
                  className="rounded-xl border border-border/70 bg-card p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground break-words">
                        {donor.name || "Unnamed donor"}
                      </p>
                      <p className="text-xs text-muted-foreground break-words">
                        {donor.email || "No email"}
                      </p>
                      <p className="text-xs text-muted-foreground break-words">
                        {donor.city || "Unknown city"}
                      </p>
                    </div>
                    <span className="blood-group-pill blood-a text-xs shrink-0">
                      {donor.bloodGroup || "--"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
                        Eligibility
                      </p>
                      {renderEligibilityBadge(donor.eligibility)}
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
                        Availability
                      </p>
                      <p className="text-foreground">
                        {formatAvailabilityLabel(donor.availabilityStatus)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
                        Donations
                      </p>
                      <p className="font-medium text-foreground">
                        {donor.totalDonations}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
                        Last Donation
                      </p>
                      <p className="text-foreground text-xs">
                        {donor.daysSince >= DONATION_GAP_DAYS
                          ? "90+ days ago"
                          : `${donor.daysSince} days ago`}
                      </p>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Donor
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Blood Group
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Eligibility
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Availability
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Donations
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 px-4 text-center text-sm text-muted-foreground"
                    >
                      Loading donor data...
                    </td>
                  </tr>
                ) : donorRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 px-4 text-center text-sm text-muted-foreground"
                    >
                      No donors match the selected search and filters.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((donor) => (
                    <tr
                      key={donor._id}
                      className="border-b border-border/50 hover:bg-muted/50 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <p className="font-medium text-foreground">
                          {donor.name || "Unnamed donor"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {donor.email || "No email"} •{" "}
                          {donor.city || "Unknown city"}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <span className="blood-group-pill blood-a text-sm">
                          {donor.bloodGroup || "--"}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        {renderEligibilityBadge(donor.eligibility)}
                      </td>
                      <td className="py-4 px-4 text-sm text-muted-foreground">
                        {formatAvailabilityLabel(donor.availabilityStatus)}
                      </td>
                      <td className="py-4 px-4 text-sm font-medium text-foreground">
                        {donor.totalDonations}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={
                  isLoading || donorRows.length === 0 || currentPage === 1
                }
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={
                  isLoading ||
                  donorRows.length === 0 ||
                  currentPage === totalPages
                }
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
