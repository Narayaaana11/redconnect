import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Download,
  Eye,
  User,
  MapPin,
  Activity,
  Lock,
  Unlock,
  AlertOctagon,
  Loader2,
  RefreshCw,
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
import { adminApi, type ApiSecurityLog } from "@/lib/api";
import { getAuthUser } from "@/lib/auth";
import { onSecurityLogCreated } from "@/lib/socket";
import { useToast } from "@/hooks/use-toast";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.03 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const PAGE_SIZE = 30;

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

const formatEventType = (type?: string) => {
  const normalized = String(type || "system")
    .replace(/[_-]/g, " ")
    .trim();
  if (!normalized) return "System";
  return normalized
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const getTypeIcon = (type?: string) => {
  const normalized = String(type || "").toLowerCase();

  if (normalized === "login")
    return <Unlock className="w-4 h-4 text-success" />;
  if (normalized === "logout")
    return <Lock className="w-4 h-4 text-muted-foreground" />;
  if (normalized === "failed_login")
    return <AlertTriangle className="w-4 h-4 text-warning" />;
  if (normalized === "password_change")
    return <Shield className="w-4 h-4 text-info" />;
  if (normalized === "profile_update")
    return <User className="w-4 h-4 text-info" />;
  if (normalized === "admin_action")
    return <Activity className="w-4 h-4 text-warning" />;
  if (
    normalized === "request_created" ||
    normalized === "request_status_change"
  ) {
    return <AlertTriangle className="w-4 h-4 text-warning" />;
  }
  if (normalized === "donation_recorded")
    return <CheckCircle className="w-4 h-4 text-success" />;
  if (normalized === "suspicious")
    return <AlertOctagon className="w-4 h-4 text-critical" />;

  return <Eye className="w-4 h-4 text-info" />;
};

const getSeverityBadge = (severity: string) => {
  if (severity === "critical") {
    return (
      <span className="text-xs px-2 py-1 bg-critical/10 text-critical rounded-full">
        Critical
      </span>
    );
  }

  if (severity === "warning") {
    return (
      <span className="text-xs px-2 py-1 bg-warning/10 text-warning rounded-full">
        Warning
      </span>
    );
  }

  return (
    <span className="text-xs px-2 py-1 bg-info/10 text-info rounded-full">
      Info
    </span>
  );
};

const toCsv = (rows: ApiSecurityLog[]) => {
  const escapeCell = (value: unknown) => {
    const raw = String(value ?? "");
    return `"${raw.replace(/"/g, '""')}"`;
  };

  const header = [
    "Time",
    "Event Type",
    "Action",
    "Severity",
    "User",
    "Email",
    "IP",
    "Location",
  ];
  const body = rows.map((log) => {
    const timestamp = log.createdAt
      ? new Date(log.createdAt).toISOString()
      : "";
    return [
      timestamp,
      formatEventType(log.type),
      log.action || "",
      log.severity || "info",
      log.userName || "Unknown",
      log.email || "",
      log.ip || "",
      log.location || "",
    ]
      .map(escapeCell)
      .join(",");
  });

  return [header.map(escapeCell).join(","), ...body].join("\n");
};

const downloadCsv = (filename: string, csv: string) => {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default function SecurityLogs() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const userName =
    (typeof authUser?.fullName === "string" && authUser.fullName) ||
    (typeof authUser?.name === "string" && authUser.name) ||
    "Admin";
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [logs, setLogs] = useState<ApiSecurityLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const loadLogs = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }

      try {
        const payload = await adminApi.listSecurityLogs({
          page: currentPage,
          limit: PAGE_SIZE,
          search: searchQuery.trim() || undefined,
          severity: severityFilter !== "all" ? severityFilter : undefined,
          type: typeFilter !== "all" ? typeFilter : undefined,
        });

        setLogs(payload.logs || []);
        setTotal(payload.meta?.total || 0);
      } catch (error: unknown) {
        if (!silent) {
          toast({
            title: "Could not load security logs",
            description:
              error instanceof Error ? error.message : "Please try again.",
          });
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [currentPage, searchQuery, severityFilter, typeFilter, toast],
  );

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    const offSecurityLog = onSecurityLogCreated(() => {
      void loadLogs(true);
    });

    return () => {
      offSecurityLog();
    };
  }, [loadLogs]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, severityFilter, typeFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const criticalLogs = useMemo(
    () => logs.filter((log) => log.severity === "critical"),
    [logs],
  );

  const stats = useMemo(
    () => ({
      total,
      critical: logs.filter((log) => log.severity === "critical").length,
      warnings: logs.filter((log) => log.severity === "warning").length,
      logins: logs.filter((log) => log.type === "login").length,
    }),
    [logs, total],
  );

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const payload = await adminApi.listSecurityLogs({
        page: 1,
        limit: 500,
        search: searchQuery.trim() || undefined,
        severity: severityFilter !== "all" ? severityFilter : undefined,
        type: typeFilter !== "all" ? typeFilter : undefined,
      });

      const exportLogs = payload.logs || [];
      if (exportLogs.length === 0) {
        toast({
          title: "No records to export",
          description: "Adjust filters or wait for new events.",
        });
        return;
      }

      const csv = toCsv(exportLogs);
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      downloadCsv(`security-logs-${timestamp}.csv`, csv);
      toast({
        title: "Security logs exported",
        description: `${exportLogs.length} event records downloaded.`,
      });
    } catch (error: unknown) {
      toast({
        title: "Export failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsExporting(false);
    }
  }, [searchQuery, severityFilter, typeFilter, toast]);

  return (
    <DashboardLayout userRole="admin" userName={userName}>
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
              Security Logs
            </h1>
            <p className="text-muted-foreground">
              Monitor security events, audit trails, and suspicious activity in
              realtime.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => void loadLogs()}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              {isLoading ? "Refreshing..." : "Refresh"}
            </Button>
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={isExporting}
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              {isExporting ? "Exporting..." : "Export Logs"}
            </Button>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="card-dashboard text-center">
            <Activity className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{stats.total}</p>
            <p className="text-sm text-muted-foreground">Total Events</p>
          </div>
          <div className="card-dashboard text-center">
            <AlertOctagon className="w-8 h-8 text-critical mx-auto mb-2" />
            <p className="text-2xl font-bold text-critical">{stats.critical}</p>
            <p className="text-sm text-muted-foreground">Critical (Page)</p>
          </div>
          <div className="card-dashboard text-center">
            <AlertTriangle className="w-8 h-8 text-warning mx-auto mb-2" />
            <p className="text-2xl font-bold text-warning">{stats.warnings}</p>
            <p className="text-sm text-muted-foreground">Warnings (Page)</p>
          </div>
          <div className="card-dashboard text-center">
            <Unlock className="w-8 h-8 text-success mx-auto mb-2" />
            <p className="text-2xl font-bold text-success">{stats.logins}</p>
            <p className="text-sm text-muted-foreground">Logins (Page)</p>
          </div>
        </motion.div>

        {criticalLogs.length > 0 && (
          <motion.div
            variants={itemVariants}
            className="card-dashboard border-critical/30 bg-critical/5"
          >
            <div className="flex items-center gap-2 mb-4">
              <AlertOctagon className="w-5 h-5 text-critical" />
              <h2 className="font-semibold text-foreground">
                Critical Security Alerts
              </h2>
            </div>
            <div className="space-y-3">
              {criticalLogs.slice(0, 5).map((log) => (
                <div
                  key={log._id}
                  className="p-4 bg-background rounded-xl flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-critical/10 flex items-center justify-center flex-shrink-0">
                      {getTypeIcon(log.type)}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {log.action}
                      </p>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {log.email || "Unknown email"}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {log.ip || "Unknown IP"}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {toRelativeTime(log.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {getSeverityBadge(String(log.severity || "info"))}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div variants={itemVariants} className="card-dashboard">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by action, user, email, IP, or location"
                className="pl-10"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-full md:w-40">
                <AlertTriangle className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-52">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Event Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="login">Login</SelectItem>
                <SelectItem value="failed_login">Failed Login</SelectItem>
                <SelectItem value="password_change">Password Change</SelectItem>
                <SelectItem value="profile_update">Profile Update</SelectItem>
                <SelectItem value="request_created">Request Created</SelectItem>
                <SelectItem value="request_status_change">
                  Request Status Change
                </SelectItem>
                <SelectItem value="donation_recorded">
                  Donation Recorded
                </SelectItem>
                <SelectItem value="admin_action">Admin Action</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="card-dashboard overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Event
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    User
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    IP Address
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Location
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Time
                  </th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">
                    Severity
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 px-4 text-center text-sm text-muted-foreground"
                    >
                      Loading security logs...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 px-4 text-center text-sm text-muted-foreground"
                    >
                      No security events found for the current filters.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <motion.tr
                      key={log._id}
                      variants={itemVariants}
                      className={`border-b border-border/50 hover:bg-muted/50 transition-colors ${
                        log.severity === "critical" ? "bg-critical/5" : ""
                      }`}
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                              log.severity === "critical"
                                ? "bg-critical/10"
                                : log.severity === "warning"
                                  ? "bg-warning/10"
                                  : "bg-muted"
                            }`}
                          >
                            {getTypeIcon(log.type)}
                          </div>
                          <div>
                            <p className="text-sm text-foreground">
                              {log.action}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatEventType(log.type)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {log.userName || "Unknown user"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {log.email || "No email"}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sm text-muted-foreground font-mono">
                        {log.ip || "Unknown"}
                      </td>
                      <td className="py-4 px-4 text-sm text-muted-foreground">
                        {log.location || "Unknown"}
                      </td>
                      <td className="py-4 px-4 text-sm text-muted-foreground">
                        {toRelativeTime(log.createdAt)}
                      </td>
                      <td className="py-4 px-4">
                        {getSeverityBadge(String(log.severity || "info"))}
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              {logs.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}-
              {(currentPage - 1) * PAGE_SIZE + logs.length} of {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1 || isLoading}
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={currentPage >= totalPages || isLoading}
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
