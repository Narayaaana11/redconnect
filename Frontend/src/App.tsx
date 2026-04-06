import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { getAuthToken, getAuthUserRole } from "./lib/auth";
import {
  connectSocket,
  disconnectSocket,
  onNewRequest,
  onRequestCreated,
} from "./lib/socket";
import { useToast } from "@/hooks/use-toast";
import Index from "./pages/Index";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Contact from "./pages/Contact";
import Consent from "./pages/Consent";
import ForgotPassword from "./pages/ForgotPassword";
import DonorDashboard from "./pages/DonorDashboard";
import RequestBlood from "./pages/RequestBlood";
import BloodCamps from "./pages/BloodCamps";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

// Donor pages
import DonationsHistory from "./pages/donor/DonationsHistory";
import Availability from "./pages/donor/Availability";
import Profile from "./pages/donor/Profile";
import Notifications from "./pages/donor/Notifications";

// Receiver pages
import ReceiverDashboard from "./pages/receiver/ReceiverDashboard";
import FindDonors from "./pages/receiver/FindDonors";
import BloodRequests from "./pages/receiver/BloodRequests";

// Admin pages
import DonorsManagement from "./pages/admin/DonorsManagement";
import DonorLookup from "./pages/admin/DonorLookup";
import CampsManagement from "./pages/admin/CampsManagement";
import Collaboration from "./pages/admin/Collaboration";
import Analytics from "./pages/admin/Analytics";
import UsersManagement from "./pages/admin/UsersManagement";
import SecurityLogs from "./pages/admin/SecurityLogs";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  if (!getAuthToken()) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

type AppRole = "donor" | "receiver" | "hospital" | "admin";

const RoleProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: JSX.Element;
  allowedRoles: AppRole[];
}) => {
  if (!getAuthToken()) {
    return <Navigate to="/login" replace />;
  }

  const role = getAuthUserRole();
  if (!role || !allowedRoles.includes(role as AppRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const DashboardHome = () => {
  const role = getAuthUserRole();

  if (role === "donor") {
    return <Navigate to="/donor-dashboard" replace />;
  }

  if (role === "admin") {
    return <Navigate to="/dashboard/analytics" replace />;
  }

  return <Navigate to="/receiver-dashboard" replace />;
};

const App = () => {
  const { toast } = useToast();

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    connectSocket();

    const handleRequestToast = (payload: Record<string, unknown>) => {
      const units = payload.unitsRequired ?? payload.unitsNeeded;
      const bloodGroup = payload.bloodGroup ?? "Unknown group";
      const hospital = payload.hospital ?? "Unknown hospital";

      toast({
        title: "New Blood Request Nearby",
        description: `${String(units)} units of ${String(bloodGroup)} needed at ${String(hospital)}`,
      });
    };

    const off = onNewRequest(handleRequestToast);
    const offRequestCreated = onRequestCreated(handleRequestToast);

    return () => {
      off();
      offRequestCreated();
      disconnectSocket();
    };
  }, [toast]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/consent" element={<Consent />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/blood-camps" element={<BloodCamps />} />
            <Route path="/request-blood" element={<RequestBlood />} />

            {/* Dashboard routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardHome />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donor-dashboard"
              element={
                <RoleProtectedRoute allowedRoles={["donor"]}>
                  <DonorDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/settings"
              element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/requests/new"
              element={
                <RoleProtectedRoute
                  allowedRoles={["receiver", "hospital", "admin"]}
                >
                  <RequestBlood />
                </RoleProtectedRoute>
              }
            />

            {/* Donor routes */}
            <Route
              path="/dashboard/donations"
              element={
                <RoleProtectedRoute allowedRoles={["donor"]}>
                  <DonationsHistory />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/availability"
              element={
                <RoleProtectedRoute allowedRoles={["donor"]}>
                  <Availability />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/profile"
              element={
                <RoleProtectedRoute
                  allowedRoles={["donor", "receiver", "hospital", "admin"]}
                >
                  <Profile />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/notifications"
              element={
                <RoleProtectedRoute
                  allowedRoles={["donor", "receiver", "hospital", "admin"]}
                >
                  <Notifications />
                </RoleProtectedRoute>
              }
            />

            {/* Receiver routes */}
            <Route
              path="/receiver-dashboard"
              element={
                <RoleProtectedRoute
                  allowedRoles={["receiver", "hospital", "admin"]}
                >
                  <ReceiverDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/find-donors"
              element={
                <RoleProtectedRoute
                  allowedRoles={["receiver", "hospital", "admin"]}
                >
                  <FindDonors />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/requests"
              element={
                <RoleProtectedRoute
                  allowedRoles={["receiver", "hospital", "admin"]}
                >
                  <BloodRequests />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/find-donors"
              element={
                <ProtectedRoute>
                  <Navigate to="/dashboard/find-donors" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests"
              element={
                <ProtectedRoute>
                  <Navigate to="/dashboard/requests" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Navigate to="/dashboard/profile" replace />
                </ProtectedRoute>
              }
            />

            {/* Admin routes */}
            <Route
              path="/dashboard/donors"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <DonorsManagement />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/lookup"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <DonorLookup />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/camps"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <CampsManagement />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/collaboration"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <Collaboration />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/analytics"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <Analytics />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/users"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <UsersManagement />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/security"
              element={
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <SecurityLogs />
                </RoleProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
