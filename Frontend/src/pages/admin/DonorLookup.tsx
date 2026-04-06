import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Search, Droplets, MapPin, Phone, Mail, CheckCircle, Clock, AlertCircle, History, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { donorApi, type ApiDonorDetails, type ApiUser } from '@/lib/api';
import { onDonationCreated } from '@/lib/socket';
import { useToast } from '@/hooks/use-toast';

const DONATION_GAP_DAYS = 90;
const LOOKUP_PAGE_SIZE = 100;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const getReadableAvailability = (status?: string) => {
  if (!status) return 'Available';
  return status
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const getDonorCode = (id?: string) => (id ? `RCD-${id.slice(-6).toUpperCase()}` : 'RCD-UNKNOWN');

const isNotFoundApiError = (error: unknown) =>
  Boolean(
    typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      (error as { status?: unknown }).status === 404,
  );

export default function DonorLookup() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [foundDonor, setFoundDonor] = useState<ApiDonorDetails | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSyncingDirectory, setIsSyncingDirectory] = useState(false);
  const [donorDirectory, setDonorDirectory] = useState<ApiUser[]>([]);

  const fetchDonorDirectory = useCallback(async () => {
    setIsSyncingDirectory(true);

    try {
      const allDonors: ApiUser[] = [];
      let page = 1;
      let total = 0;

      do {
        const payload = await donorApi.list({ page, limit: LOOKUP_PAGE_SIZE });
        const batch = payload.donors || [];
        allDonors.push(...batch);
        total = payload.meta?.total || allDonors.length;
        page += 1;
        if (batch.length === 0) break;
      } while (allDonors.length < total);

      setDonorDirectory(allDonors);
      return allDonors;
    } catch (error) {
      toast({
        title: 'Could not sync donor index',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
      return [];
    } finally {
      setIsSyncingDirectory(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchDonorDirectory();
  }, [fetchDonorDirectory]);

  useEffect(() => {
    const offDonationCreated = onDonationCreated((payload) => {
      void fetchDonorDirectory();

      const donorId = typeof payload.donorId === 'string' ? payload.donorId : '';
      if (!foundDonor?._id || !donorId || donorId !== foundDonor._id) {
        return;
      }

      donorApi
        .getById(foundDonor._id)
        .then((donorDetails) => {
          setFoundDonor(donorDetails);
        })
        .catch(() => {
          // Ignore silent realtime refresh errors for lookup details.
        });
    });

    return () => {
      offDonationCreated();
    };
  }, [fetchDonorDirectory, foundDonor?._id]);

  const findDirectoryMatch = (query: string, donors: ApiUser[]) => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return null;

    const exactMatch = donors.find((donor) => {
      const donorCode = getDonorCode(donor._id).toLowerCase();
      return (
        donorCode === normalizedQuery ||
        donor._id.toLowerCase() === normalizedQuery ||
        String(donor.email || '').toLowerCase() === normalizedQuery
      );
    });

    if (exactMatch) return exactMatch;

    return donors.find((donor) =>
      [donor.name, donor.email, donor.city, donor.bloodGroup]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedQuery)),
    );
  };

  const handleSearch = async () => {
    const query = searchQuery.trim();
    if (!query) {
      toast({
        title: 'Enter a lookup value',
        description: 'Use donor ID, user id, or donor email to search.',
      });
      return;
    }

    setIsSearching(true);

    try {
      if (OBJECT_ID_PATTERN.test(query)) {
        try {
          const donorDetails = await donorApi.getById(query);
          setFoundDonor(donorDetails);
          return;
        } catch (error) {
          if (!isNotFoundApiError(error)) {
            throw error;
          }
        }
      }

      const directory = donorDirectory.length > 0 ? donorDirectory : await fetchDonorDirectory();
      const match = findDirectoryMatch(query, directory);

      if (!match) {
        setFoundDonor(null);
        toast({
          title: 'Donor not found',
          description: 'Try a donor ID, internal user id, or donor email.',
        });
        return;
      }

      const donorDetails = await donorApi.getById(match._id);
      setFoundDonor(donorDetails);
    } catch (error) {
      toast({
        title: 'Lookup failed',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setIsSearching(false);
    }
  };

  const lastDonation = foundDonor?.donations?.[0]?.donationDate || foundDonor?.donations?.[0]?.createdAt;
  const daysSinceLastDonation = lastDonation
    ? Math.max(0, Math.floor((Date.now() - new Date(lastDonation).getTime()) / (1000 * 60 * 60 * 24)))
    : DONATION_GAP_DAYS;
  const daysUntilEligible = Math.max(0, DONATION_GAP_DAYS - daysSinceLastDonation);
  const eligibilityProgress = Math.min(100, Math.round((daysSinceLastDonation / DONATION_GAP_DAYS) * 100));

  return (
    <DashboardLayout userRole="camp_admin" userName="City Hospital Admin">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">Donor Lookup</h1>
          <p className="text-muted-foreground">Search live donor records by donor ID, user id, or email.</p>
        </div>

        <div className="card-dashboard">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Enter donor ID, user id, or email" className="pl-10" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && handleSearch()} />
            </div>
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            {isSyncingDirectory ? 'Syncing live donor index...' : `Indexed ${donorDirectory.length} donors for fast lookup.`}
          </p>
        </div>

        {!foundDonor && !isSearching && (
          <div className="card-dashboard text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
              <Search className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Search for a donor</h3>
            <p className="text-muted-foreground max-w-md mx-auto">Live donor data and recent donation history will appear here after lookup.</p>
          </div>
        )}

        {foundDonor && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <div className="card-dashboard text-center">
                <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-3xl font-bold text-primary">
                    {(foundDonor.name || 'D')
                      .split(' ')
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('')
                      .toUpperCase()}
                  </span>
                </div>
                <h2 className="text-xl font-semibold text-foreground">{foundDonor.name || 'Unnamed donor'}</h2>
                <p className="text-sm text-muted-foreground font-mono mb-4">{getDonorCode(foundDonor._id)}</p>
                <div className="flex items-center justify-center gap-2 mb-4">
                  <span className="blood-group-pill blood-a">{foundDonor.bloodGroup || '--'}</span>
                  <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-sm">{getReadableAvailability(foundDonor.availabilityStatus)}</span>
                </div>
              </div>

              <div className="card-dashboard">
                <h3 className="font-semibold text-foreground mb-4">Contact Information</h3>
                <div className="space-y-3 text-sm">
                  <p className="flex items-center gap-2 text-muted-foreground"><Phone className="w-4 h-4" />{String(foundDonor.phone || 'No phone')}</p>
                  <p className="flex items-center gap-2 text-muted-foreground"><Mail className="w-4 h-4" />{String(foundDonor.email || 'No email')}</p>
                  <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4" />{String(foundDonor.city || 'Unknown city')}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <div className="card-dashboard">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  Eligibility Status
                </h3>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Last donation: {lastDonation ? new Date(lastDonation).toLocaleDateString('en-IN') : 'No donation yet'}</p>
                    <p className="text-sm text-muted-foreground">{daysSinceLastDonation} days since donation</p>
                  </div>
                  {daysUntilEligible === 0 ? (
                    <span className="badge-available"><CheckCircle className="w-4 h-4" /> Eligible Now</span>
                  ) : (
                    <span className="badge-pending"><AlertCircle className="w-4 h-4" /> {daysUntilEligible} days left</span>
                  )}
                </div>
                <Progress value={eligibilityProgress} className="h-3" />
              </div>

              <div className="card-dashboard">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  Donation History
                </h3>
                <div className="space-y-3">
                  {(foundDonor.donations || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No donation history recorded yet.</p>
                  ) : (
                    foundDonor.donations?.map((donation) => (
                      <div key={donation._id} className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Droplets className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">
                              {typeof donation.requestId === 'string' ? 'Blood request' : donation.requestId?.hospital || 'Partner Hospital'}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(donation.donationDate || donation.createdAt || Date.now()).toLocaleDateString('en-IN')}
                            </p>
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">{donation.status || 'scheduled'}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
