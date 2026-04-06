import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Moon,
  Sun,
  Lock,
  Mail,
  Phone,
  Save,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { authApi, type AuthApiUser } from "@/lib/api";
import { getAuthUserRole, setAuthUser } from "@/lib/auth";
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

const UI_PREFERENCES_KEY = "redconnect_ui_preferences";

type ThemeValue = "light" | "dark" | "system";

type UiPreferences = {
  theme: ThemeValue;
  language: string;
  compactMode: boolean;
};

type LayoutRole =
  | "donor"
  | "receiver"
  | "hospital"
  | "admin"
  | "camp_admin"
  | "super_admin";

const readUiPreferences = (): UiPreferences => {
  if (typeof window === "undefined") {
    return { theme: "system", language: "en", compactMode: false };
  }

  const fallback = {
    theme: "system" as ThemeValue,
    language: "en",
    compactMode: false,
  };
  const raw = window.localStorage.getItem(UI_PREFERENCES_KEY);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      theme:
        parsed.theme === "light" ||
        parsed.theme === "dark" ||
        parsed.theme === "system"
          ? parsed.theme
          : fallback.theme,
      language:
        typeof parsed.language === "string" && parsed.language.trim()
          ? parsed.language
          : fallback.language,
      compactMode: Boolean(parsed.compactMode),
    };
  } catch {
    return fallback;
  }
};

const writeUiPreferences = (preferences: UiPreferences) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(UI_PREFERENCES_KEY, JSON.stringify(preferences));
};

export default function Settings() {
  const { toast } = useToast();
  const rawRole = getAuthUserRole();
  const role: LayoutRole =
    rawRole === "patient"
      ? "receiver"
      : rawRole === "camp_admin" || rawRole === "super_admin"
        ? "admin"
        : rawRole || "receiver";

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingAccount, setIsSavingAccount] = useState(false);
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);
  const [isSavingAppearance, setIsSavingAppearance] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [settings, setSettings] = useState({
    fullName: "User",
    email: "",
    phone: "",
    city: "",
    emailNotifications: true,
    smsNotifications: false,
    urgentAlerts: true,
    weeklyReport: true,
    availabilityStatus: "available",
    maxDistanceKm: "25",
    theme: "system" as ThemeValue,
    language: "en",
    compactMode: false,
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const applyUserToState = useCallback((user: AuthApiUser) => {
    const notificationPreferences =
      typeof user.notificationPreferences === "object" &&
      user.notificationPreferences !== null
        ? (user.notificationPreferences as Record<string, unknown>)
        : {};

    setSettings((prev) => ({
      ...prev,
      fullName:
        (typeof user.fullName === "string" && user.fullName) ||
        (typeof user.name === "string" && user.name) ||
        prev.fullName,
      email: typeof user.email === "string" ? user.email : prev.email,
      phone: typeof user.phone === "string" ? user.phone : prev.phone,
      city: typeof user.city === "string" ? user.city : prev.city,
      availabilityStatus:
        typeof user.availabilityStatus === "string"
          ? user.availabilityStatus
          : prev.availabilityStatus,
      maxDistanceKm:
        typeof user.maxDistanceKm === "number" &&
        Number.isFinite(user.maxDistanceKm)
          ? String(user.maxDistanceKm)
          : prev.maxDistanceKm,
      emailNotifications:
        typeof notificationPreferences.emailNotifications === "boolean"
          ? notificationPreferences.emailNotifications
          : prev.emailNotifications,
      smsNotifications:
        typeof notificationPreferences.smsNotifications === "boolean"
          ? notificationPreferences.smsNotifications
          : prev.smsNotifications,
      urgentAlerts:
        typeof notificationPreferences.urgentAlerts === "boolean"
          ? notificationPreferences.urgentAlerts
          : prev.urgentAlerts,
      weeklyReport:
        typeof notificationPreferences.weeklyDigest === "boolean"
          ? notificationPreferences.weeklyDigest
          : prev.weeklyReport,
    }));
  }, []);

  useEffect(() => {
    const uiPreferences = readUiPreferences();
    setSettings((prev) => ({
      ...prev,
      theme: uiPreferences.theme,
      language: uiPreferences.language,
      compactMode: uiPreferences.compactMode,
    }));

    const loadCurrentUser = async () => {
      setIsLoading(true);
      try {
        const payload = await authApi.me();
        const user = payload.user;
        setAuthUser(user);
        applyUserToState(user);
      } catch (error: unknown) {
        toast({
          title: "Could not load settings",
          description:
            error instanceof Error ? error.message : "Please try again.",
        });
      } finally {
        setIsLoading(false);
      }
    };

    void loadCurrentUser();
  }, [applyUserToState, toast]);

  const handleSaveAccount = useCallback(async () => {
    setIsSavingAccount(true);
    try {
      const payload = await authApi.updateMe({
        fullName: settings.fullName,
        phone: settings.phone,
        city: settings.city,
      });

      setAuthUser(payload.user);
      applyUserToState(payload.user);
      toast({
        title: "Account updated",
        description: "Profile information has been saved.",
      });
    } catch (error: unknown) {
      toast({
        title: "Could not save account details",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsSavingAccount(false);
    }
  }, [
    applyUserToState,
    settings.city,
    settings.fullName,
    settings.phone,
    toast,
  ]);

  const handleSaveNotifications = useCallback(async () => {
    setIsSavingNotifications(true);
    try {
      const payload = await authApi.updateMe({
        notificationPreferences: {
          emailNotifications: settings.emailNotifications,
          smsNotifications: settings.smsNotifications,
          urgentAlerts: settings.urgentAlerts,
          weeklyDigest: settings.weeklyReport,
        },
      });

      setAuthUser(payload.user);
      applyUserToState(payload.user);
      toast({
        title: "Notification preferences saved",
        description: "Your notification channels were updated successfully.",
      });
    } catch (error: unknown) {
      toast({
        title: "Could not save notification preferences",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsSavingNotifications(false);
    }
  }, [
    applyUserToState,
    settings.emailNotifications,
    settings.smsNotifications,
    settings.urgentAlerts,
    settings.weeklyReport,
    toast,
  ]);

  const handleSaveSecurity = useCallback(async () => {
    const maxDistance = Number(settings.maxDistanceKm);
    if (!Number.isFinite(maxDistance) || maxDistance < 1 || maxDistance > 500) {
      toast({
        title: "Invalid distance limit",
        description: "Maximum distance must be between 1 and 500 km.",
      });
      return;
    }

    setIsSavingSecurity(true);
    try {
      const payload = await authApi.updateMe({
        availabilityStatus: settings.availabilityStatus,
        maxDistanceKm: Math.round(maxDistance),
      });

      setAuthUser(payload.user);
      applyUserToState(payload.user);
      toast({
        title: "Security preferences updated",
        description: "Availability and matching radius settings were saved.",
      });
    } catch (error: unknown) {
      toast({
        title: "Could not save security settings",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsSavingSecurity(false);
    }
  }, [
    applyUserToState,
    settings.availabilityStatus,
    settings.maxDistanceKm,
    toast,
  ]);

  const handleChangePassword = useCallback(async () => {
    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      toast({
        title: "Missing password fields",
        description: "Fill all password inputs before updating.",
      });
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      toast({
        title: "Weak password",
        description: "New password must be at least 8 characters.",
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        title: "Password mismatch",
        description: "Confirm password must match the new password.",
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await authApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      toast({
        title: "Password updated",
        description: "Your password has been changed successfully.",
      });
    } catch (error: unknown) {
      toast({
        title: "Password update failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsChangingPassword(false);
    }
  }, [passwordForm, toast]);

  const handleSaveAppearance = useCallback(() => {
    setIsSavingAppearance(true);
    try {
      const nextPreferences: UiPreferences = {
        theme: settings.theme,
        language: settings.language,
        compactMode: settings.compactMode,
      };
      writeUiPreferences(nextPreferences);

      if (typeof document !== "undefined") {
        document.documentElement.dataset.theme = nextPreferences.theme;
        document.documentElement.dataset.compact = nextPreferences.compactMode
          ? "true"
          : "false";
      }

      toast({
        title: "Appearance settings saved",
        description: "UI preferences will persist on your next sessions.",
      });
    } finally {
      setIsSavingAppearance(false);
    }
  }, [settings.compactMode, settings.language, settings.theme, toast]);

  return (
    <DashboardLayout userRole={role} userName={settings.fullName || "User"}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6 max-w-4xl"
      >
        <motion.div variants={itemVariants}>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
            Settings
          </h1>
          <p className="text-muted-foreground">
            Manage your account, notification preferences, and security
            controls.
          </p>
        </motion.div>

        {isLoading ? (
          <motion.div
            variants={itemVariants}
            className="card-dashboard text-sm text-muted-foreground"
          >
            Loading your settings...
          </motion.div>
        ) : (
          <motion.div variants={itemVariants}>
            <Tabs defaultValue="account" className="w-full">
              <TabsList className="grid w-full grid-cols-4 mb-6">
                <TabsTrigger
                  value="account"
                  className="flex items-center gap-2"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">Account</span>
                </TabsTrigger>
                <TabsTrigger
                  value="notifications"
                  className="flex items-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  <span className="hidden sm:inline">Notifications</span>
                </TabsTrigger>
                <TabsTrigger
                  value="security"
                  className="flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Security</span>
                </TabsTrigger>
                <TabsTrigger
                  value="appearance"
                  className="flex items-center gap-2"
                >
                  <Palette className="w-4 h-4" />
                  <span className="hidden sm:inline">Appearance</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="account" className="space-y-6">
                <div className="card-dashboard">
                  <h3 className="font-semibold text-foreground mb-6">
                    Account Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <Label className="form-label">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          value={settings.fullName}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              fullName: event.target.value,
                            }))
                          }
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label className="form-label">Email Address</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            value={settings.email}
                            className="pl-10"
                            disabled
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="form-label">Phone Number</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            value={settings.phone}
                            onChange={(event) =>
                              setSettings((prev) => ({
                                ...prev,
                                phone: event.target.value,
                              }))
                            }
                            className="pl-10"
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label className="form-label">City</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          value={settings.city}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              city: event.target.value,
                            }))
                          }
                          className="pl-10"
                          placeholder="Enter your city"
                        />
                      </div>
                    </div>
                    <Button
                      onClick={() => void handleSaveAccount()}
                      disabled={isSavingAccount}
                    >
                      {isSavingAccount ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      {isSavingAccount ? "Saving..." : "Save Account"}
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="notifications" className="space-y-6">
                <div className="card-dashboard">
                  <h3 className="font-semibold text-foreground mb-6">
                    Notification Preferences
                  </h3>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Mail className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            Email Notifications
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Receive updates via email
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.emailNotifications}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({
                            ...prev,
                            emailNotifications: checked,
                          }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                          <Phone className="w-5 h-5 text-info" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            SMS Notifications
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Get text messages for urgent updates
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.smsNotifications}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({
                            ...prev,
                            smsNotifications: checked,
                          }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                          <Bell className="w-5 h-5 text-warning" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            Urgent Alerts
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Immediate alerts for critical blood requests
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.urgentAlerts}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({
                            ...prev,
                            urgentAlerts: checked,
                          }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                          <Mail className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            Weekly Digest
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Summary of activity every week
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.weeklyReport}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({
                            ...prev,
                            weeklyReport: checked,
                          }))
                        }
                      />
                    </div>

                    <Button
                      onClick={() => void handleSaveNotifications()}
                      disabled={isSavingNotifications}
                    >
                      {isSavingNotifications ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      {isSavingNotifications
                        ? "Saving..."
                        : "Save Notification Preferences"}
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="security" className="space-y-6">
                <div className="card-dashboard">
                  <h3 className="font-semibold text-foreground mb-6">
                    Security and Matching Controls
                  </h3>
                  <div className="space-y-6">
                    <div>
                      <Label className="form-label">Availability Status</Label>
                      <Select
                        value={settings.availabilityStatus}
                        onValueChange={(value) =>
                          setSettings((prev) => ({
                            ...prev,
                            availabilityStatus: value,
                          }))
                        }
                      >
                        <SelectTrigger className="w-full md:w-72">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="available">Available</SelectItem>
                          <SelectItem value="emergency_only">
                            Emergency Only
                          </SelectItem>
                          <SelectItem value="temporarily_unavailable">
                            Temporarily Unavailable
                          </SelectItem>
                          <SelectItem value="unavailable">
                            Unavailable
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="form-label">
                        Maximum Match Distance (km)
                      </Label>
                      <div className="relative md:w-72">
                        <Compass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          type="number"
                          min="1"
                          max="500"
                          value={settings.maxDistanceKm}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              maxDistanceKm: event.target.value,
                            }))
                          }
                          className="pl-10"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Used while matching donor requests in your area.
                      </p>
                    </div>

                    <Button
                      onClick={() => void handleSaveSecurity()}
                      disabled={isSavingSecurity}
                    >
                      {isSavingSecurity ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      {isSavingSecurity
                        ? "Saving..."
                        : "Save Security Settings"}
                    </Button>
                  </div>
                </div>

                <div className="card-dashboard">
                  <h3 className="font-semibold text-foreground mb-6">
                    Change Password
                  </h3>
                  <div className="space-y-4 max-w-md">
                    <div>
                      <Label className="form-label">Current Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter current password"
                          className="pl-10 pr-10"
                          value={passwordForm.currentPassword}
                          onChange={(event) =>
                            setPasswordForm((prev) => ({
                              ...prev,
                              currentPassword: event.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <Label className="form-label">New Password</Label>
                      <Input
                        type="password"
                        placeholder="Enter new password"
                        value={passwordForm.newPassword}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            newPassword: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label className="form-label">Confirm New Password</Label>
                      <Input
                        type="password"
                        placeholder="Confirm new password"
                        value={passwordForm.confirmPassword}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            confirmPassword: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <Button
                      onClick={() => void handleChangePassword()}
                      disabled={isChangingPassword}
                    >
                      {isChangingPassword ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Lock className="w-4 h-4 mr-2" />
                      )}
                      {isChangingPassword ? "Updating..." : "Update Password"}
                    </Button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="appearance" className="space-y-6">
                <div className="card-dashboard">
                  <h3 className="font-semibold text-foreground mb-6">
                    Appearance Preferences
                  </h3>
                  <div className="space-y-6">
                    <div>
                      <Label className="form-label">Theme</Label>
                      <div className="grid grid-cols-3 gap-3 mt-2">
                        {[
                          { value: "light", icon: Sun, label: "Light" },
                          { value: "dark", icon: Moon, label: "Dark" },
                          { value: "system", icon: Palette, label: "System" },
                        ].map((themeOption) => (
                          <button
                            key={themeOption.value}
                            onClick={() =>
                              setSettings((prev) => ({
                                ...prev,
                                theme: themeOption.value as ThemeValue,
                              }))
                            }
                            className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                              settings.theme === themeOption.value
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <themeOption.icon
                              className={`w-6 h-6 ${
                                settings.theme === themeOption.value
                                  ? "text-primary"
                                  : "text-muted-foreground"
                              }`}
                            />
                            <span
                              className={`text-sm font-medium ${
                                settings.theme === themeOption.value
                                  ? "text-foreground"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {themeOption.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <Label className="form-label">Language</Label>
                      <Select
                        value={settings.language}
                        onValueChange={(value) =>
                          setSettings((prev) => ({ ...prev, language: value }))
                        }
                      >
                        <SelectTrigger className="w-full md:w-60">
                          <Globe className="w-4 h-4 mr-2" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en">English</SelectItem>
                          <SelectItem value="es">Spanish</SelectItem>
                          <SelectItem value="fr">French</SelectItem>
                          <SelectItem value="de">German</SelectItem>
                          <SelectItem value="hi">Hindi</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">
                          Compact Mode
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Reduce spacing and density across dashboard cards
                        </p>
                      </div>
                      <Switch
                        checked={settings.compactMode}
                        onCheckedChange={(checked) =>
                          setSettings((prev) => ({
                            ...prev,
                            compactMode: checked,
                          }))
                        }
                      />
                    </div>

                    <Button
                      onClick={handleSaveAppearance}
                      disabled={isSavingAppearance}
                    >
                      {isSavingAppearance ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      {isSavingAppearance ? "Saving..." : "Save Appearance"}
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
