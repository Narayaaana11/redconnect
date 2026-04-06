import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Search, Filter, MapPin, Droplets, Clock, CheckCircle, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { donorApi, type ApiDonation, type ApiUser } from '@/lib/api';
import { getAuthUser, getAuthUserRole } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';

const DONATION_GAP_DAYS = 90;

const getLastDonationDate = (donorId: string, donations: ApiDonation[]) => {
  const donation = donations.find((entry) => {
    if (typeof entry.donorId === 'string') return entry.donorId === donorId;
    return entry.donorId?._id === donorId;
  });
  return donation?.donationDate || donation?.createdAt || '';
};

const getDaysSince = (value?: string) => {
  if (!value) return DONATION_GAP_DAYS;
  return Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / (1000 * 60 * 60 * 24)));
};

export default function FindDonors() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const role = getAuthUserRole();
  const userName =
    (typeof authUser?.fullName === 'string' && authUser.fullName) ||
    (typeof authUser?.name === 'string' && authUser.name) ||
    'Hospital Team';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBloodGroup, setSelectedBloodGroup] = useState('all');
  const [selectedAvailability, setSelectedAvailability] = useState('all');
  const [donors, setDonors] = useState<ApiUser[]>([]);
  const [donations, setDonations] = useState<ApiDonation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDonors = async () => {
      setIsLoading(true);
      try {
        const [donorPayload, donationPayload] = await Promise.all([
          donorApi.list({
            bloodGroup: selectedBloodGroup !== 'all' ? selectedBloodGroup : undefined,
            availabilityStatus: selectedAvailability !== 'all' ? selectedAvailability : undefined,
            limit: 200,
          }),
          donorApi.listDonations(),
        ]);

        setDonors(donorPayload.donors || []);
        setDonations(donationPayload.donations || []);
      } catch (error) {
        toast({
          title: 'Could not load donors',
          description: error instanceof Error ? error.message : 'Please try again.',
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadDonors();
  }, [selectedAvailability, selectedBloodGroup, toast]);

  const filteredDonors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return donors
      .map((donor) => {
        const lastDonation = getLastDonationDate(donor._id, donations);
        const daysSinceLastDonation = getDaysSince(lastDonation);
        const isEligible = daysSinceLastDonation >= DONATION_GAP_DAYS;
        return {
          ...donor,
          lastDonation,
          daysSinceLastDonation,
          isEligible,
        };
      })
      .filter((donor) => {
        if (!query) return true;
        return [donor.name, donor.email, donor.city, donor.bloodGroup]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      })
      .sort((a, b) => {
        if (a.isEligible !== b.isEligible) return a.isEligible ? -1 : 1;
        return a.daysSinceLastDonation - b.daysSinceLastDonation;
      });
  }, [donations, donors, searchQuery]);

  const bloodGroupStats = useMemo(() => {
    const groups = ['A+', 'O-', 'B+', 'AB+'];
    return Object.fromEntries(
      groups.map((group) => [
        group,
        filteredDonors.filter((donor) => donor.bloodGroup === group && donor.isEligible).length,
      ]),
    );
  }, [filteredDonors]);

  const layoutRole = role === 'admin' ? 'admin' : role === 'hospital' ? 'hospital' : 'receiver';

  return (
    <DashboardLayout userRole={layoutRole} userName={userName}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">Find Donors</h1>
          <p className="text-muted-foreground">
            Search real donor records by blood group, availability, and recent donation history.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(bloodGroupStats).map(([group, count]) => (
            <div key={group} className="card-dashboard text-center">
              <span className="text-2xl font-bold text-primary">{group}</span>
              <p className="text-sm text-muted-foreground mt-1">{count} eligible donors</p>
            </div>
          ))}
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
            <Select value={selectedBloodGroup} onValueChange={setSelectedBloodGroup}>
              <SelectTrigger className="w-full md:w-40">
                <Droplets className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Blood Group" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Groups</SelectItem>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                  <SelectItem key={group} value={group}>
                    {group}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedAvailability} onValueChange={setSelectedAvailability}>
              <SelectTrigger className="w-full md:w-44">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Availability" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="emergency_only">Emergency Only</SelectItem>
                <SelectItem value="temporarily_unavailable">Temporarily Unavailable</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground">{filteredDonors.length}</span> donors
          </p>
          <p className="text-xs text-muted-foreground">Eligibility is calculated from recorded donations and the 90-day wait rule.</p>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <div className="card-dashboard text-sm text-muted-foreground">Loading donor records...</div>
          ) : filteredDonors.length === 0 ? (
            <div className="card-dashboard text-sm text-muted-foreground">No donors match the current filters.</div>
          ) : (
            filteredDonors.map((donor) => {
              const availability = donor.availabilityStatus || 'available';
              const availabilityLabel =
                availability === 'emergency_only'
                  ? 'Emergency Only'
                  : availability === 'temporarily_unavailable'
                    ? 'Temporarily Unavailable'
                    : 'Available';

              return (
                <div key={donor._id} className="card-dashboard hover:shadow-md transition-shadow">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                        <span className="text-lg font-bold text-primary">
                          {(donor.name || 'D')
                            .split(' ')
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join('')
                            .toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="blood-group-pill blood-a text-sm">{donor.bloodGroup || '--'}</span>
                          {donor.isEligible ? (
                            <span className="badge-available">
                              <CheckCircle className="w-3 h-3" /> Eligible
                            </span>
                          ) : (
                            <span className="badge-pending">
                              <Clock className="w-3 h-3" /> {DONATION_GAP_DAYS - donor.daysSinceLastDonation} days left
                            </span>
                          )}
                          <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                            {availabilityLabel}
                          </span>
                        </div>
                        <p className="font-medium text-foreground">{donor.name || 'Unnamed donor'}</p>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {donor.city || 'Unknown city'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            Last donation: {donor.lastDonation ? `${donor.daysSinceLastDonation} days ago` : 'No donation yet'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right hidden md:block">
                        <p className="text-sm font-medium text-foreground">{donor.email || 'No email'}</p>
                        <p className="text-xs text-muted-foreground">Protected donor contact</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!donor.isEligible || availability === 'temporarily_unavailable' || availability === 'unavailable'}
                        onClick={() =>
                          toast({
                            title: 'Donor shortlist ready',
                            description: `${donor.name || 'This donor'} can now be targeted from your active blood request workflow.`,
                          })
                        }
                      >
                        <User className="w-4 h-4 mr-1" />
                        Shortlist
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
