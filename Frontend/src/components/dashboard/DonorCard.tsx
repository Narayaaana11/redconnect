import { MapPin, Calendar, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AvailabilityStatus, BloodGroup } from '@/types';

interface DonorCardProps {
  name: string;
  bloodGroup: BloodGroup;
  location: string;
  lastDonation: string | null;
  availabilityStatus: AvailabilityStatus;
  donationCount: number;
  isEligible: boolean;
  onContact?: () => void;
  onViewProfile?: () => void;
}

export function DonorCard({
  name,
  bloodGroup,
  location,
  lastDonation,
  availabilityStatus,
  donationCount,
  isEligible,
  onContact,
  onViewProfile,
}: DonorCardProps) {
  const getBloodColor = (group: BloodGroup) => {
    if (group.startsWith('AB')) return 'blood-ab';
    if (group.startsWith('A')) return 'blood-a';
    if (group.startsWith('B')) return 'blood-b';
    return 'blood-o';
  };

  const getStatusBadge = () => {
    switch (availabilityStatus) {
      case 'available':
        return (
          <span className="badge-available flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Available
          </span>
        );
      case 'temporarily_unavailable':
        return (
          <span className="badge-unavailable flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Unavailable
          </span>
        );
      case 'emergency_only':
        return (
          <span className="badge-emergency flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Emergency Only
          </span>
        );
    }
  };

  return (
    <div className="bg-card rounded-xl p-5 border border-border hover:shadow-card transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`blood-group-pill ${getBloodColor(bloodGroup)} text-sm w-10 h-10`}>
            {bloodGroup}
          </div>
          <div>
            <h4 className="font-semibold text-foreground">{name}</h4>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="w-3 h-3" />
              {location}
            </div>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 py-4 border-y border-border">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Last Donation</p>
          <div className="flex items-center gap-1 text-sm text-foreground">
            <Calendar className="w-3 h-3 text-muted-foreground" />
            {lastDonation || 'No record'}
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Donations</p>
          <p className="text-sm font-semibold text-foreground">{donationCount}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className={`text-sm font-medium ${isEligible ? 'text-success' : 'text-muted-foreground'}`}>
          {isEligible ? '✓ Eligible to donate' : 'Not eligible yet'}
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onViewProfile}>
            View
          </Button>
          <Button size="sm" onClick={onContact} disabled={!isEligible || availabilityStatus === 'temporarily_unavailable'}>
            Contact
          </Button>
        </div>
      </div>
    </div>
  );
}
