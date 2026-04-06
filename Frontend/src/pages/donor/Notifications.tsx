import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  BellOff,
  Droplets,
  AlertTriangle,
  CheckCircle,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { notificationApi, type ApiNotification } from "@/lib/api";
import { getAuthUser } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { onNewRequest } from "@/lib/socket";

const toRelativeTime = (isoDate?: string) => {
  if (!isoDate) return "just now";
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

export default function Notifications() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const userName =
    (typeof authUser?.fullName === "string" && authUser.fullName) ||
    (typeof authUser?.name === "string" && authUser.name) ||
    "Donor";
  const bloodGroup =
    typeof authUser?.bloodGroup === "string" ? authUser.bloodGroup : "";
  const city =
    typeof authUser?.city === "string" ? authUser.city.toLowerCase() : "";

  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const loadNotifications = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }

      try {
        const payload = await notificationApi.list({ limit: 100 });
        const allNotifications = payload.notifications || [];

        const scoped = allNotifications.filter((notification) => {
          const requestBloodGroup = String(notification.data?.bloodGroup || "");
          const requestCity = String(
            notification.data?.city || "",
          ).toLowerCase();

          if (!bloodGroup && !city) return true;
          if (
            requestBloodGroup &&
            bloodGroup &&
            requestBloodGroup === bloodGroup
          )
            return true;
          if (requestCity && city && requestCity === city) return true;

          if (!requestBloodGroup && !requestCity) {
            return true;
          }

          return false;
        });

        setNotifications(scoped);
      } catch (error) {
        if (!silent) {
          toast({
            title: "Could not load notifications",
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
    [bloodGroup, city, toast],
  );

  useEffect(() => {
    void loadNotifications();

    const off = onNewRequest((payload) => {
      const eventId =
        typeof payload.eventId === "string" ? payload.eventId : undefined;
      const notificationId =
        typeof payload.notificationId === "string"
          ? payload.notificationId
          : `live-${Date.now()}`;

      setNotifications((current) => {
        if (eventId && current.some((item) => item.eventId === eventId)) {
          return current;
        }

        if (current.some((item) => item._id === notificationId)) {
          return current;
        }

        const item: ApiNotification = {
          _id: notificationId,
          type: "new_request",
          title: "New urgent request received",
          message: `${String(payload.unitsRequired || 0)} units of ${String(payload.bloodGroup || "--")} needed at ${String(payload.hospital || "Partner Hospital")}.`,
          eventId,
          read: false,
          createdAt:
            typeof payload.timestamp === "string"
              ? payload.timestamp
              : new Date().toISOString(),
          data: {
            requestId: payload.requestId,
            bloodGroup: payload.bloodGroup,
            city: payload.city,
            hospital: payload.hospital,
            unitsRequired: payload.unitsRequired,
            urgencyLevel: payload.urgencyLevel,
          },
        };

        return [item, ...current];
      });

      // Reconcile local optimistic state with persisted notifications.
      void loadNotifications(true);
    });

    return () => off();
  }, [loadNotifications]);

  const markAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((current) =>
        current.map((item) => ({ ...item, read: true })),
      );
    } catch (error) {
      toast({
        title: "Could not update notifications",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    }
  };

  const markAsRead = async (notificationId: string) => {
    setNotifications((current) =>
      current.map((item) =>
        item._id === notificationId ? { ...item, read: true } : item,
      ),
    );

    if (notificationId.startsWith("live-")) return;

    try {
      await notificationApi.markRead(notificationId);
    } catch (error) {
      setNotifications((current) =>
        current.map((item) =>
          item._id === notificationId ? { ...item, read: false } : item,
        ),
      );

      toast({
        title: "Could not update notification",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    }
  };

  const filteredNotifications = useMemo(() => {
    if (filter === "unread") return notifications.filter((item) => !item.read);
    if (filter === "requests")
      return notifications.filter((item) => item.type === "new_request");
    return notifications;
  }, [filter, notifications]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <DashboardLayout userRole="donor" userName={userName}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6 max-w-4xl"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              Notifications {unreadCount > 0 ? `(${unreadCount} new)` : ""}
            </h1>
            <p className="text-muted-foreground">
              Live alerts from request matching, donation tracking, and donor
              reminders.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-36">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="unread">Unread</SelectItem>
                <SelectItem value="requests">Requests</SelectItem>
              </SelectContent>
            </Select>
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={markAllRead}>
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {isLoading && (
          <div className="card-dashboard text-sm text-muted-foreground">
            Loading notifications...
          </div>
        )}

        {filteredNotifications.length === 0 ? (
          <div className="card-dashboard text-center py-12">
            <BellOff className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">
              No notifications
            </p>
            <p className="text-muted-foreground">You’re all caught up.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification) => (
              <div
                key={notification._id}
                className={`card-dashboard ${notification.read ? "" : "border-l-4 border-l-primary bg-primary/5"}`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    {notification.type === "new_request" ? (
                      <Droplets className="w-5 h-5 text-primary" />
                    ) : notification.type === "donation_update" ? (
                      <CheckCircle className="w-5 h-5 text-success" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-warning" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {notification.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {notification.message}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {toRelativeTime(notification.createdAt)}
                      </span>
                    </div>

                    {!notification.read && (
                      <div className="mt-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => markAsRead(notification._id)}
                        >
                          Mark read
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
