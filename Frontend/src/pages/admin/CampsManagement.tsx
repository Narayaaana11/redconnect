import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  CheckCircle,
  Building2,
  Target,
  Droplets,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  adminApi,
  type ApiDonation,
  type ApiRequest,
  type ApiUser,
} from '@/lib/api';
import { onDonationCreated, onRequestCreated } from '@/lib/socket';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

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

interface CampZone {
  id: string;
  hospital: string;
  city: string;
  targetDonors: number;
  registeredDonors: number;
  activeRequests: number;
  fulfilledRequests: number;
  requiredUnits: number;
  status: 'upcoming' | 'ongoing' | 'completed';
}

interface CampPaginationRange {
  start: number;
  end: number;
}

const DASHBOARD_FETCH_PAGE_SIZE = 100;
const SECTION_PAGE_SIZE_OPTIONS = [4, 8, 12];

const isActiveRequest = (status?: string) => {
  const resolved = status || 'pending';
  return (
    resolved === 'created' ||
    resolved === 'pending' ||
    resolved === 'matching' ||
    resolved === 'accepted'
  );
};

const resolveDonationHospital = (donation: ApiDonation) => {
  if (!donation.requestId || typeof donation.requestId === 'string') {
    return 'Partner Hospital';
  }
  return donation.requestId.hospital || 'Partner Hospital';
};

const mapUrgencyLabel = (value?: string) => {
  if (value === 'critical') return 'Critical';
  if (value === 'high') return 'High Priority';
  if (value === 'medium') return 'Medium';
  return 'Normal';
};

const mapStatusLabel = (value?: string) => {
  if (value === 'matching') return 'Matching';
  if (value === 'fulfilled') return 'Fulfilled';
  if (value === 'cancelled') return 'Cancelled';
  if (value === 'accepted') return 'Accepted';
  if (value === 'created') return 'Created';
  return 'Pending';
};

const toRelativeTime = (isoDate?: string) => {
  if (!isoDate) return 'just now';
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

export default function CampsManagement() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [requests, setRequests] = useState<ApiRequest[]>([]);
  const [donations, setDonations] = useState<ApiDonation[]>([]);
  const [selectedCamp, setSelectedCamp] = useState<CampZone | null>(null);
  const [isCampDialogOpen, setIsCampDialogOpen] = useState(false);
  const [pageSize, setPageSize] = useState(4);
  const [sectionPages, setSectionPages] = useState({
    ongoing: 1,
    upcoming: 1,
    completed: 1,
  });

  const loadCampData = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchAllUsers = async () => {
        const allUsers: ApiUser[] = [];
        let page = 1;
        let total = 0;

        do {
          const payload = await adminApi.listUsers(page, DASHBOARD_FETCH_PAGE_SIZE);
          const batch = payload.users || [];
          allUsers.push(...batch);
          total = payload.meta?.total || allUsers.length;
          page += 1;
          if (batch.length === 0) break;
        } while (allUsers.length < total);

        return allUsers;
      };

      const fetchAllRequests = async () => {
        const allRequests: ApiRequest[] = [];
        let page = 1;
        let total = 0;

        do {
          const payload = await adminApi.listRequests(page, DASHBOARD_FETCH_PAGE_SIZE);
          const batch = payload.requests || [];
          allRequests.push(...batch);
          total = payload.meta?.total || allRequests.length;
          page += 1;
          if (batch.length === 0) break;
        } while (allRequests.length < total);

        return allRequests;
      };

      const fetchAllDonations = async () => {
        const allDonations: ApiDonation[] = [];
        let page = 1;
        let total = 0;

        do {
          const payload = await adminApi.listDonations(page, DASHBOARD_FETCH_PAGE_SIZE);
          const batch = payload.donations || [];
          allDonations.push(...batch);
          total = payload.meta?.total || allDonations.length;
          page += 1;
          if (batch.length === 0) break;
        } while (allDonations.length < total);

        return allDonations;
      };

      const [allUsers, allRequests, allDonations] = await Promise.all([
        fetchAllUsers(),
        fetchAllRequests(),
        fetchAllDonations(),
      ]);

      setUsers(allUsers);
      setRequests(allRequests);
      setDonations(allDonations);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to load camps dashboard.';
      toast({
        title: 'Camps dashboard unavailable',
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCampData();
  }, [loadCampData]);

  useEffect(() => {
    const offDonation = onDonationCreated(() => {
      void loadCampData();
    });

    const offRequest = onRequestCreated(() => {
      void loadCampData();
    });

    return () => {
      offDonation();
      offRequest();
    };
  }, [loadCampData]);

  const camps = useMemo(() => {
    const campMap = new Map<string, CampZone>();

    users
      .filter((user) => user.role === 'hospital' || user.role === 'receiver')
      .forEach((user) => {
        const hospital = user.name || 'Partner Hospital';
        const city = user.city || 'Unknown city';
        const key = `${hospital}::${city}`;

        campMap.set(key, {
          id: key,
          hospital,
          city,
          targetDonors: 20,
          registeredDonors: 0,
          activeRequests: 0,
          fulfilledRequests: 0,
          requiredUnits: 0,
          status: 'upcoming',
        });
      });

    requests.forEach((request) => {
      const hospital = request.hospital || 'Partner Hospital';
      const city = request.city || 'Unknown city';
      const key = `${hospital}::${city}`;

      if (!campMap.has(key)) {
        campMap.set(key, {
          id: key,
          hospital,
          city,
          targetDonors: 20,
          registeredDonors: 0,
          activeRequests: 0,
          fulfilledRequests: 0,
          requiredUnits: 0,
          status: 'upcoming',
        });
      }

      const zone = campMap.get(key);
      if (!zone) return;

      if (request.status === 'fulfilled') {
        zone.fulfilledRequests += 1;
      } else if (isActiveRequest(request.status)) {
        zone.activeRequests += 1;
      }

      zone.requiredUnits += Number(request.unitsRequired || 0);
    });

    donations.forEach((donation) => {
      const hospital = resolveDonationHospital(donation);
      const zone = Array.from(campMap.values()).find((item) => item.hospital === hospital);
      if (zone) {
        zone.registeredDonors += 1;
      }
    });

    return Array.from(campMap.values())
      .map((camp) => {
        const targetDonors = Math.max(10, camp.requiredUnits * 2 || camp.targetDonors);
        let status: CampZone['status'] = 'upcoming';

        if (camp.activeRequests > 0) {
          status = 'ongoing';
        } else if (camp.fulfilledRequests > 0 || camp.registeredDonors > 0) {
          status = 'completed';
        }

        return {
          ...camp,
          targetDonors,
          status,
        };
      })
      .sort((a, b) => {
        if (a.status === b.status) {
          return b.requiredUnits - a.requiredUnits;
        }
        if (a.status === 'ongoing') return -1;
        if (b.status === 'ongoing') return 1;
        if (a.status === 'upcoming') return -1;
        if (b.status === 'upcoming') return 1;
        return 0;
      });
  }, [donations, requests, users]);

  const ongoingCamps = camps.filter((camp) => camp.status === 'ongoing');
  const upcomingCamps = camps.filter((camp) => camp.status === 'upcoming');
  const completedCamps = camps.filter((camp) => camp.status === 'completed');

  const totalPages = useMemo(
    () => ({
      ongoing: Math.max(1, Math.ceil(ongoingCamps.length / pageSize)),
      upcoming: Math.max(1, Math.ceil(upcomingCamps.length / pageSize)),
      completed: Math.max(1, Math.ceil(completedCamps.length / pageSize)),
    }),
    [completedCamps.length, ongoingCamps.length, pageSize, upcomingCamps.length],
  );

  useEffect(() => {
    setSectionPages({ ongoing: 1, upcoming: 1, completed: 1 });
  }, [pageSize]);

  useEffect(() => {
    setSectionPages((previous) => ({
      ongoing: Math.min(previous.ongoing, totalPages.ongoing),
      upcoming: Math.min(previous.upcoming, totalPages.upcoming),
      completed: Math.min(previous.completed, totalPages.completed),
    }));
  }, [totalPages]);

  const paginatedOngoing = useMemo(() => {
    const start = (sectionPages.ongoing - 1) * pageSize;
    return ongoingCamps.slice(start, start + pageSize);
  }, [ongoingCamps, pageSize, sectionPages.ongoing]);

  const paginatedUpcoming = useMemo(() => {
    const start = (sectionPages.upcoming - 1) * pageSize;
    return upcomingCamps.slice(start, start + pageSize);
  }, [pageSize, sectionPages.upcoming, upcomingCamps]);

  const paginatedCompleted = useMemo(() => {
    const start = (sectionPages.completed - 1) * pageSize;
    return completedCamps.slice(start, start + pageSize);
  }, [completedCamps, pageSize, sectionPages.completed]);

  const getRange = useCallback(
    (total: number, page: number): CampPaginationRange => {
      if (total === 0) return { start: 0, end: 0 };
      const start = (page - 1) * pageSize + 1;
      const end = Math.min(page * pageSize, total);
      return { start, end };
    },
    [pageSize],
  );

  const ongoingRange = getRange(ongoingCamps.length, sectionPages.ongoing);
  const upcomingRange = getRange(upcomingCamps.length, sectionPages.upcoming);
  const completedRange = getRange(completedCamps.length, sectionPages.completed);

  const totalRegistered = camps.reduce((acc, camp) => acc + camp.registeredDonors, 0);
  const totalTarget = camps.reduce((acc, camp) => acc + camp.targetDonors, 0);
  const goalProgress = totalTarget > 0 ? Math.round((totalRegistered / totalTarget) * 100) : 0;

  const selectedCampRequests = useMemo(() => {
    if (!selectedCamp) return [];

    const normalizedHospital = selectedCamp.hospital.trim().toLowerCase();
    const normalizedCity = selectedCamp.city.trim().toLowerCase();

    return requests
      .filter((request) => {
        const requestHospital = String(request.hospital || '').trim().toLowerCase();
        const requestCity = String(request.city || '').trim().toLowerCase();
        return requestHospital === normalizedHospital && requestCity === normalizedCity;
      })
      .sort((a, b) => {
        const aTime = new Date(a.createdAt || 0).getTime();
        const bTime = new Date(b.createdAt || 0).getTime();
        return bTime - aTime;
      });
  }, [requests, selectedCamp]);

  const selectedCampActiveRequests = selectedCampRequests.filter((request) =>
    isActiveRequest(request.status),
  );

  const openCampDialog = useCallback((camp: CampZone) => {
    setSelectedCamp(camp);
    setIsCampDialogOpen(true);
  }, []);

  const closeCampDialog = useCallback((open: boolean) => {
    setIsCampDialogOpen(open);
    if (!open) {
      setSelectedCamp(null);
    }
  }, []);

  const PaginationControls = ({
    section,
    page,
    pageCount,
    total,
    range,
  }: {
    section: 'ongoing' | 'upcoming' | 'completed';
    page: number;
    pageCount: number;
    total: number;
    range: CampPaginationRange;
  }) => (
    <div className="card-dashboard py-3 px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        {total === 0
          ? 'No records'
          : `Showing ${range.start}-${range.end} of ${total}`}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setSectionPages((previous) => ({
              ...previous,
              [section]: Math.max(1, previous[section] - 1),
            }))
          }
          disabled={page <= 1}
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Prev
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setSectionPages((previous) => ({
              ...previous,
              [section]: Math.min(pageCount, previous[section] + 1),
            }))
          }
          disabled={page >= pageCount}
        >
          Next <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );

  const getStatusBadge = (status: CampZone['status']) => {
    switch (status) {
      case 'upcoming':
        return <span className="badge-pending"><Clock className="w-3 h-3" /> Upcoming</span>;
      case 'ongoing':
        return <span className="badge-available"><CheckCircle className="w-3 h-3" /> Ongoing</span>;
      case 'completed':
        return <span className="badge-fulfilled"><CheckCircle className="w-3 h-3" /> Completed</span>;
    }
  };

  return (
    <DashboardLayout userRole="camp_admin" userName="City Hospital Admin">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        <motion.div variants={itemVariants} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              Hospital & Blood Donation Camps Dashboard
            </h1>
            <p className="text-muted-foreground">
              Track active demand zones and camp performance from live platform data
            </p>
          </div>
          <Button variant="outline" onClick={loadCampData} disabled={isLoading}>
            <RefreshCw className="w-4 h-4 mr-2" />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </motion.div>

        {isLoading && (
          <motion.div variants={itemVariants} className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            Loading camp dashboard data...
          </motion.div>
        )}

        <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-dashboard text-center">
            <Calendar className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{camps.length}</p>
            <p className="text-sm text-muted-foreground">Hospital Camp Nodes</p>
          </div>
          <div className="card-dashboard text-center">
            <Clock className="w-8 h-8 text-warning mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{ongoingCamps.length}</p>
            <p className="text-sm text-muted-foreground">Ongoing</p>
          </div>
          <div className="card-dashboard text-center">
            <Users className="w-8 h-8 text-success mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{totalRegistered}</p>
            <p className="text-sm text-muted-foreground">Registered Donors</p>
          </div>
          <div className="card-dashboard text-center">
            <Target className="w-8 h-8 text-info mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{goalProgress}%</p>
            <p className="text-sm text-muted-foreground">Goal Progress</p>
          </div>
        </motion.div>

        {ongoingCamps.length > 0 && (
          <motion.div variants={itemVariants}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-success" />
                Ongoing Camp Zones
              </h2>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Rows</span>
                <Select value={String(pageSize)} onValueChange={(value) => setPageSize(Number(value))}>
                  <SelectTrigger className="h-8 w-20">
                    <SelectValue placeholder="4" />
                  </SelectTrigger>
                  <SelectContent>
                    {SECTION_PAGE_SIZE_OPTIONS.map((option) => (
                      <SelectItem key={option} value={String(option)}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <PaginationControls
              section="ongoing"
              page={sectionPages.ongoing}
              pageCount={totalPages.ongoing}
              total={ongoingCamps.length}
              range={ongoingRange}
            />

            <div className="space-y-4">
              {paginatedOngoing.map((camp) => (
                <div key={camp.id} className="card-dashboard border-success/30 bg-success/5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-xl bg-success/10 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-7 h-7 text-success" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground">{camp.hospital}</h3>
                          {getStatusBadge(camp.status)}
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {camp.city}
                          </span>
                          <span className="flex items-center gap-1">
                            <Droplets className="w-4 h-4" />
                            {camp.requiredUnits} units required
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-success">{camp.registeredDonors}</p>
                        <p className="text-xs text-muted-foreground">of {camp.targetDonors} donors</p>
                      </div>
                      <Button variant="outline" onClick={() => openCampDialog(camp)}>View Live</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <PaginationControls
              section="ongoing"
              page={sectionPages.ongoing}
              pageCount={totalPages.ongoing}
              total={ongoingCamps.length}
              range={ongoingRange}
            />
          </motion.div>
        )}

        <motion.div variants={itemVariants}>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-warning" />
            Upcoming Camp Opportunities
          </h2>
          {upcomingCamps.length > 0 ? (
              <>
                <PaginationControls
                  section="upcoming"
                  page={sectionPages.upcoming}
                  pageCount={totalPages.upcoming}
                  total={upcomingCamps.length}
                  range={upcomingRange}
                />
                <div className="grid md:grid-cols-2 gap-4">
                {paginatedUpcoming.map((camp) => (
                <motion.div
                  key={camp.id}
                  className="card-dashboard hover:shadow-md transition-shadow"
                  whileHover={{ scale: 1.01 }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">{camp.hospital}</h3>
                        {getStatusBadge(camp.status)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm text-muted-foreground mb-4">
                    <p className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      To be scheduled
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {camp.city}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-bold text-foreground">{camp.registeredDonors}/{camp.targetDonors}</p>
                      <p className="text-xs text-muted-foreground">expected donor turnout</p>
                    </div>
                    <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${Math.min((camp.registeredDonors / camp.targetDonors) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
              </div>
              <PaginationControls
                section="upcoming"
                page={sectionPages.upcoming}
                pageCount={totalPages.upcoming}
                total={upcomingCamps.length}
                range={upcomingRange}
              />
            </>
          ) : (
            <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
              No upcoming camp opportunities found from current hospital demand.
            </div>
          )}
        </motion.div>

        <motion.div variants={itemVariants}>
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-muted-foreground" />
            Recently Completed
          </h2>
          <PaginationControls
            section="completed"
            page={sectionPages.completed}
            pageCount={totalPages.completed}
            total={completedCamps.length}
            range={completedRange}
          />
          <div className="card-dashboard">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Hospital</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">City</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Fulfilled Requests</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Donor Turnout</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCompleted.map((camp) => (
                    <tr key={camp.id} className="border-b border-border/50 hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium text-foreground">{camp.hospital}</td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{camp.city}</td>
                      <td className="py-3 px-4 text-sm font-medium text-foreground">{camp.fulfilledRequests}</td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{camp.registeredDonors}</td>
                      <td className="py-3 px-4">{getStatusBadge(camp.status)}</td>
                    </tr>
                  ))}
                  {completedCamps.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-sm text-muted-foreground">
                        No completed camp records yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <PaginationControls
            section="completed"
            page={sectionPages.completed}
            pageCount={totalPages.completed}
            total={completedCamps.length}
            range={completedRange}
          />
        </motion.div>

        <Dialog open={isCampDialogOpen} onOpenChange={closeCampDialog}>
          <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedCamp?.hospital || 'Camp Zone'}</DialogTitle>
              <DialogDescription>
                Live visibility into active requests, donor turnout, and operational readiness.
              </DialogDescription>
            </DialogHeader>

            {selectedCamp && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">City</p>
                    <p className="font-semibold text-foreground">{selectedCamp.city}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">Required Units</p>
                    <p className="font-semibold text-foreground">{selectedCamp.requiredUnits}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">Active Requests</p>
                    <p className="font-semibold text-foreground">{selectedCamp.activeRequests}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground mb-1">Donor Turnout</p>
                    <p className="font-semibold text-foreground">{selectedCamp.registeredDonors}/{selectedCamp.targetDonors}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-4 space-y-3">
                  <h3 className="font-semibold text-foreground">Live Requests in This Zone</h3>
                  {selectedCampRequests.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No requests currently mapped to this zone.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedCampRequests.map((request) => (
                        <div key={request._id} className="rounded-lg border border-border/70 p-3">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <p className="font-medium text-foreground">
                              {request.bloodGroup || '--'} • {Number(request.unitsRequired || 0)} units
                            </p>
                            <div className="flex gap-2 text-xs">
                              <span className="px-2 py-1 rounded-full bg-muted text-muted-foreground">
                                {mapUrgencyLabel(request.urgencyLevel)}
                              </span>
                              <span className="px-2 py-1 rounded-full bg-muted text-muted-foreground">
                                {mapStatusLabel(request.status)}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {toRelativeTime(request.createdAt)} • {isActiveRequest(request.status) ? 'Active' : 'Closed'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setIsCampDialogOpen(false);
                      navigate('/dashboard/requests');
                    }}
                  >
                    Open Requests
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setIsCampDialogOpen(false);
                      navigate('/dashboard/lookup');
                    }}
                  >
                    Open Donor Lookup
                  </Button>
                </div>

                <div className="text-xs text-muted-foreground">
                  Active requests: {selectedCampActiveRequests.length} • Fulfilled requests: {selectedCamp.fulfilledRequests}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
}
