import { MapPin, Clock, User, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { UrgencyLevel, RequestStatus, BloodGroup } from "@/types";

interface RequestCardProps {
  id: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  urgency: UrgencyLevel;
  status: RequestStatus;
  hospital: string;
  city: string;
  postedTime: string;
  matchedDonors: number;
  onViewDetails?: () => void;
  onRespond?: () => void;
  viewDetailsDisabled?: boolean;
  respondDisabled?: boolean;
  respondLabel?: string;
}

export function RequestCard({
  bloodGroup,
  unitsNeeded,
  urgency,
  status,
  hospital,
  city,
  postedTime,
  matchedDonors,
  onViewDetails,
  onRespond,
  viewDetailsDisabled = false,
  respondDisabled = false,
  respondLabel = "Respond",
}: RequestCardProps) {
  const getBloodColor = (group: BloodGroup) => {
    if (group.startsWith("AB")) return "blood-ab";
    if (group.startsWith("A")) return "blood-a";
    if (group.startsWith("B")) return "blood-b";
    return "blood-o";
  };

  const getUrgencyBadge = () => {
    switch (urgency) {
      case "critical":
        return <span className="badge-critical">Critical</span>;
      case "high":
        return <span className="badge-high">High Priority</span>;
      case "medium":
        return <span className="badge-normal">Medium</span>;
      default:
        return <span className="badge-normal">Normal</span>;
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case "created":
        return (
          <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">
            Created
          </span>
        );
      case "pending":
        return (
          <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">
            Pending
          </span>
        );
      case "matching":
        return (
          <span className="text-xs bg-info/10 text-info px-2 py-1 rounded-full">
            Matching
          </span>
        );
      case "accepted":
        return (
          <span className="text-xs bg-success/10 text-success px-2 py-1 rounded-full">
            Accepted
          </span>
        );
      case "fulfilled":
        return (
          <span className="text-xs bg-success/10 text-success px-2 py-1 rounded-full">
            Fulfilled
          </span>
        );
      case "cancelled":
        return (
          <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">
            Cancelled
          </span>
        );
      case "expired":
        return (
          <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">
            Expired
          </span>
        );
    }
  };

  return (
    <div
      className={`bg-card rounded-xl p-5 border transition-shadow ${
        urgency === "critical"
          ? "border-critical/30 hover:border-critical/50"
          : "border-border hover:shadow-card"
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`blood-group-pill ${getBloodColor(bloodGroup)} text-sm w-10 h-10`}
          >
            {bloodGroup}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-2xl font-bold text-foreground">
                {unitsNeeded}
              </span>
              <span className="text-muted-foreground">units</span>
            </div>
            {getUrgencyBadge()}
          </div>
        </div>
        {getStatusBadge()}
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm text-foreground">
          <Building2 className="w-4 h-4 text-muted-foreground" />
          {hospital}
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4" />
          {city}
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4" />
          {postedTime}
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-border">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <User className="w-4 h-4" />
          {matchedDonors} donors matched
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onViewDetails}
            disabled={!onViewDetails || viewDetailsDisabled}
          >
            Details
          </Button>
          {status !== "fulfilled" &&
            status !== "expired" &&
            status !== "cancelled" && (
              <Button
                size="sm"
                variant={urgency === "critical" ? "critical" : "default"}
                onClick={onRespond}
                disabled={!onRespond || respondDisabled}
              >
                {respondLabel}
              </Button>
            )}
        </div>
      </div>
    </div>
  );
}
