import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { BloodGroupChart } from "@/components/dashboard/BloodGroupChart";
import {
  Users,
  Droplets,
  TrendingUp,
  Calendar,
  MapPin,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { useToast } from "@/hooks/use-toast";
import { adminApi } from "@/lib/api";
import { onAnalyticsUpdate, onDonationCreated } from "@/lib/socket";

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

type AnalyticsPayload = {
  metrics: {
    totalDonors: number;
    donationsThisMonth: number;
    fulfillmentRate: number;
    avgResponseTime: number;
  };
  bloodGroupData: { name: string; value: number; color: string }[];
  monthlyDonations: { month: string; donations: number; requests: number }[];
  responseRates: { month: string; rate: number }[];
  cityStats: {
    city: string;
    donors: number;
    requests: number;
    fulfillment: number;
  }[];
  shortageAlerts: {
    bloodGroup: string;
    current: number;
    needed: number;
    severity: string;
  }[];
};

const emptyAnalytics: AnalyticsPayload = {
  metrics: {
    totalDonors: 0,
    donationsThisMonth: 0,
    fulfillmentRate: 0,
    avgResponseTime: 0,
  },
  bloodGroupData: [],
  monthlyDonations: [],
  responseRates: [],
  cityStats: [],
  shortageAlerts: [],
};

export default function Analytics() {
  const { toast } = useToast();
  const [period, setPeriod] = useState("30");
  const [isLoading, setIsLoading] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsPayload>(emptyAnalytics);

  const months = useMemo(() => {
    if (period === "7") return 3;
    if (period === "30") return 6;
    if (period === "90") return 9;
    return 12;
  }, [period]);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await adminApi.getAnalyticsOverview(months);
      setAnalytics(data as AnalyticsPayload);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not load analytics data.";
      toast({
        title: "Analytics unavailable",
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [months, toast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    const offAnalytics = onAnalyticsUpdate((payload) => {
      setAnalytics(payload as AnalyticsPayload);
    });

    const offDonation = onDonationCreated(() => {
      loadAnalytics();
    });

    return () => {
      offAnalytics();
      offDonation();
    };
  }, [loadAnalytics]);

  return (
    <DashboardLayout userRole="super_admin" userName="Super Admin">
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
              Analytics Dashboard
            </h1>
            <p className="text-muted-foreground">
              Live donation trends, shortages, and area-wise performance.
            </p>
          </div>
          <div className="flex gap-3">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-36">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={loadAnalytics}
              disabled={isLoading}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              {isLoading ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="card-dashboard">
            <div className="flex items-center justify-between mb-3">
              <Users className="w-8 h-8 text-primary" />
              <span className="text-xs px-2 py-1 bg-success/10 text-success rounded-full flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Live
              </span>
            </div>
            <p className="text-3xl font-bold text-foreground">
              {analytics.metrics.totalDonors}
            </p>
            <p className="text-sm text-muted-foreground">Total Donors</p>
          </div>
          <div className="card-dashboard">
            <div className="flex items-center justify-between mb-3">
              <Droplets className="w-8 h-8 text-critical" />
              <span className="text-xs px-2 py-1 bg-success/10 text-success rounded-full">
                Live
              </span>
            </div>
            <p className="text-3xl font-bold text-foreground">
              {analytics.metrics.donationsThisMonth}
            </p>
            <p className="text-sm text-muted-foreground">
              Donations This Month
            </p>
          </div>
          <div className="card-dashboard">
            <div className="flex items-center justify-between mb-3">
              <CheckCircle className="w-8 h-8 text-success" />
              <span className="text-xs px-2 py-1 bg-success/10 text-success rounded-full">
                Live
              </span>
            </div>
            <p className="text-3xl font-bold text-foreground">
              {analytics.metrics.fulfillmentRate}%
            </p>
            <p className="text-sm text-muted-foreground">Fulfillment Rate</p>
          </div>
          <div className="card-dashboard">
            <div className="flex items-center justify-between mb-3">
              <Clock className="w-8 h-8 text-warning" />
              <span className="text-xs px-2 py-1 bg-success/10 text-success rounded-full">
                Live
              </span>
            </div>
            <p className="text-3xl font-bold text-foreground">
              {analytics.metrics.avgResponseTime}h
            </p>
            <p className="text-sm text-muted-foreground">Avg. Response Time</p>
          </div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="card-dashboard border-critical/30 bg-critical/5"
        >
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-critical" />
            <h2 className="font-semibold text-foreground">
              Blood Shortage Alerts
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {analytics.shortageAlerts.map((alert) => (
              <div
                key={alert.bloodGroup}
                className="p-4 bg-background rounded-xl"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl font-bold text-primary">
                    {alert.bloodGroup}
                  </span>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      alert.severity === "critical"
                        ? "bg-critical/10 text-critical"
                        : alert.severity === "high"
                          ? "bg-warning/10 text-warning"
                          : "bg-info/10 text-info"
                    }`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {alert.current} of {alert.needed} units available
                </p>
                <div className="w-full h-2 bg-muted rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      alert.severity === "critical"
                        ? "bg-critical"
                        : alert.severity === "high"
                          ? "bg-warning"
                          : "bg-info"
                    }`}
                    style={{
                      width: `${alert.needed > 0 ? Math.min((alert.current / alert.needed) * 100, 100) : 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          <motion.div variants={itemVariants} className="card-dashboard">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Donations vs Requests
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlyDonations}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar
                    dataKey="donations"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="requests"
                    fill="hsl(var(--muted))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div variants={itemVariants}>
            <BloodGroupChart data={analytics.bloodGroupData} />
          </motion.div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <motion.div variants={itemVariants} className="card-dashboard">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-success" />
              Response Rate Trend
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.responseRates}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [
                      `${value}%`,
                      "Response Rate",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="rate"
                    stroke="hsl(var(--success))"
                    fill="hsl(var(--success) / 0.2)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="card-dashboard">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Area-wise Statistics
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 text-sm font-medium text-muted-foreground">
                      City
                    </th>
                    <th className="text-right py-3 text-sm font-medium text-muted-foreground">
                      Donors
                    </th>
                    <th className="text-right py-3 text-sm font-medium text-muted-foreground">
                      Requests
                    </th>
                    <th className="text-right py-3 text-sm font-medium text-muted-foreground">
                      Fulfillment
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.cityStats.map((city) => (
                    <tr key={city.city} className="border-b border-border/50">
                      <td className="py-3 font-medium text-foreground">
                        {city.city}
                      </td>
                      <td className="py-3 text-right text-muted-foreground">
                        {city.donors}
                      </td>
                      <td className="py-3 text-right text-muted-foreground">
                        {city.requests}
                      </td>
                      <td className="py-3 text-right">
                        <span
                          className={`font-medium ${city.fulfillment >= 90 ? "text-success" : city.fulfillment >= 80 ? "text-warning" : "text-critical"}`}
                        >
                          {city.fulfillment}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
