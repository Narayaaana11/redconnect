import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MapPin, Clock, AlertTriangle, ArrowRight, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { donorApi, requestApi, type ApiRequest } from '@/lib/api';
import { getAuthToken, getAuthUserRole } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';

type UrgencyTag = 'critical' | 'high' | 'medium' | 'low';

type UrgentRequestItem = {
  id: string;
  bloodGroup: string;
  hospital: string;
  city: string;
  unitsNeeded: number;
  urgency: UrgencyTag;
  postedAgo: string;
};

const toRelativeTime = (isoDate?: string) => {
  if (!isoDate) return 'just now';

  const now = Date.now();
  const value = new Date(isoDate).getTime();
  const diffMs = Math.max(0, now - value);
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
};

const parseUrgency = (value?: string): UrgencyTag => {
  if (value === 'critical' || value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'medium';
};

const urgencyRank = (urgency: UrgencyTag) => {
  if (urgency === 'critical') return 3;
  if (urgency === 'high') return 2;
  if (urgency === 'medium') return 1;
  return 0;
};

const mapUrgentRequest = (request: ApiRequest): UrgentRequestItem => ({
  id: request._id,
  bloodGroup: request.bloodGroup || '--',
  hospital: request.hospital || 'Unknown hospital',
  city: request.city || 'Unknown city',
  unitsNeeded: Number(request.unitsRequired || 0),
  urgency: parseUrgency(request.urgencyLevel),
  postedAgo: toRelativeTime(request.createdAt),
});

export function UrgentRequests() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { ref, isVisible } = useScrollAnimation(0.2);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTotal, setActiveTotal] = useState(0);
  const [respondingRequestId, setRespondingRequestId] = useState<string | null>(null);
  const [urgentRequests, setUrgentRequests] = useState<UrgentRequestItem[]>([]);

  const isAuthenticated = Boolean(getAuthToken());
  const currentRole = getAuthUserRole();
  const requestsHref = !isAuthenticated
    ? '/login'
    : currentRole === 'donor'
      ? '/donor-dashboard'
      : '/dashboard/requests';

  const handleRespond = useCallback(
    async (requestId: string) => {
      if (!isAuthenticated) {
        navigate('/login');
        return;
      }

      if (currentRole !== 'donor') {
        navigate('/dashboard/requests');
        return;
      }

      setRespondingRequestId(requestId);
      try {
        await donorApi.createDonation({ requestId });
        toast({
          title: 'Response submitted',
          description: 'Thank you for responding. Your donation intent has been recorded.',
        });
        navigate('/dashboard/donations');
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : 'Could not submit your response right now.';
        toast({
          title: 'Could not respond',
          description: message,
        });
      } finally {
        setRespondingRequestId(null);
      }
    },
    [currentRole, isAuthenticated, navigate, toast],
  );

  const loadUrgentRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const payload = await requestApi.listPublicUrgent(12);
      const requests = payload?.requests || [];
      const mapped = requests.map(mapUrgentRequest);

      const prioritized = [...mapped]
        .sort((a, b) => {
          const urgencyDiff = urgencyRank(b.urgency) - urgencyRank(a.urgency);
          if (urgencyDiff !== 0) return urgencyDiff;

          const aUnits = Number(a.unitsNeeded || 0);
          const bUnits = Number(b.unitsNeeded || 0);
          return bUnits - aUnits;
        })
        .slice(0, 3);

      setUrgentRequests(prioritized);
      setActiveTotal(Number(payload?.meta?.totalActive || 0));
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not load urgent requests right now.';
      toast({
        title: 'Urgent requests unavailable',
        description: message,
      });
      setUrgentRequests([]);
      setActiveTotal(0);
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadUrgentRequests();

    const refreshId = window.setInterval(() => {
      loadUrgentRequests();
    }, 45000);

    return () => window.clearInterval(refreshId);
  }, [loadUrgentRequests]);

  const getUrgencyBadge = (urgency: UrgencyTag) => {
    if (urgency === 'critical') {
      return 'badge-critical';
    }

    if (urgency === 'high') {
      return 'badge-high';
    }

    return 'badge-normal';
  };

  const getBloodColor = (group: string) => {
    if (group.startsWith('AB')) return 'from-purple-500 to-purple-600';
    if (group.startsWith('A')) return 'from-red-500 to-red-600';
    if (group.startsWith('B')) return 'from-blue-500 to-blue-600';
    return 'from-emerald-500 to-emerald-600';
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" as const },
    },
  };

  return (
    <section ref={ref} className="py-24 lg:py-32 bg-background relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <motion.div
          className="absolute top-1/4 right-0 w-96 h-96 bg-critical/5 rounded-full blur-3xl"
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
      </div>

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16"
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <div>
            <motion.div
              className="flex items-center gap-2 mb-4"
              initial={{ opacity: 0, x: -20 }}
              animate={isVisible ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: 0.2 }}
            >
              <motion.div
                className="flex items-center gap-2 bg-critical/10 px-4 py-2 rounded-full"
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <motion.div
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <AlertTriangle className="w-5 h-5 text-critical" />
                </motion.div>
                <span className="text-critical font-semibold text-sm uppercase tracking-wider">
                  Urgent Requests
                </span>
              </motion.div>
            </motion.div>
            <h2 className="text-3xl lg:text-5xl font-display font-bold text-foreground mb-4">
              Help Needed{' '}
              <span className="text-critical relative">
                Now
                <motion.span
                  className="absolute -top-1 -right-4"
                  animate={{ rotate: [0, 15, 0, -15, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Zap className="w-6 h-6 text-critical fill-current" />
                </motion.span>
              </span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl">
              These patients urgently need blood donations. If you're a compatible donor, 
              your help could save a life today.
            </p>
          </div>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button variant="outline" size="lg" asChild>
              <Link to={requestsHref} className="gap-2">
                View All Requests
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </motion.div>
        </motion.div>

        {/* Urgent Requests Cards */}
        <motion.div
          className="grid md:grid-cols-3 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate={isVisible ? "visible" : "hidden"}
        >
          {isLoading
            ? Array.from({ length: 3 }).map((_, index) => (
                <motion.div
                  key={`loading-${index}`}
                  variants={itemVariants}
                  className="bg-card rounded-3xl p-6 border border-border animate-pulse h-80"
                >
                  <div className="w-14 h-14 rounded-2xl bg-muted mb-6" />
                  <div className="h-5 bg-muted rounded mb-4 w-3/4" />
                  <div className="h-4 bg-muted rounded mb-2 w-2/3" />
                  <div className="h-4 bg-muted rounded mb-6 w-1/2" />
                  <div className="h-10 bg-muted rounded w-full mt-8" />
                </motion.div>
              ))
            : urgentRequests.map((request, index) => (
                <motion.div
                  key={request.id}
                  variants={itemVariants}
                  className="group"
                >
                  <motion.div
                    className="bg-card rounded-3xl p-6 border border-border hover:border-critical/30 transition-all duration-500 relative overflow-hidden h-full"
                    whileHover={{ y: -8, boxShadow: "0 20px 40px -15px rgba(220, 38, 38, 0.2)" }}
                  >
                    {request.urgency === 'critical' && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-br from-critical/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                        animate={{ opacity: [0.3, 0.5, 0.3] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}

                    <div className="flex items-start justify-between mb-6 relative z-10">
                      <motion.div
                        className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${getBloodColor(request.bloodGroup)} flex items-center justify-center text-white font-bold text-lg shadow-lg`}
                        whileHover={{ scale: 1.1, rotate: 5 }}
                      >
                        {request.bloodGroup}
                      </motion.div>
                      <motion.span
                        className={getUrgencyBadge(request.urgency)}
                        animate={request.urgency === 'critical' ? { scale: [1, 1.05, 1] } : {}}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      >
                        {request.urgency === 'critical'
                          ? 'Critical'
                          : request.urgency === 'high'
                            ? 'High Priority'
                            : 'Medium Priority'}
                      </motion.span>
                    </div>

                    <h3 className="font-semibold text-lg text-foreground mb-4 relative z-10">{request.hospital}</h3>

                    <div className="space-y-3 mb-6 relative z-10">
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <span>{request.city}</span>
                      </div>
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                          <Clock className="w-4 h-4" />
                        </div>
                        <span>Posted {request.postedAgo}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-6 border-t border-border relative z-10">
                      <div>
                        <motion.p
                          className="text-3xl font-bold text-foreground"
                          initial={{ scale: 0.5 }}
                          animate={isVisible ? { scale: 1 } : {}}
                          transition={{ delay: 0.3 + index * 0.1, type: 'spring' }}
                        >
                          {request.unitsNeeded}
                        </motion.p>
                        <p className="text-sm text-muted-foreground">Units needed</p>
                      </div>
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <Button
                          size="lg"
                          variant={request.urgency === 'critical' ? 'critical' : 'default'}
                          className="shadow-lg"
                          onClick={() => {
                            void handleRespond(request.id);
                          }}
                          disabled={respondingRequestId === request.id}
                        >
                          {respondingRequestId === request.id ? 'Responding...' : 'Respond'}
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </motion.div>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
        </motion.div>

        {!isLoading && urgentRequests.length === 0 && (
          <motion.div
            className="mt-6 rounded-2xl border border-border bg-card p-4 text-center text-sm text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 1 } : {}}
          >
            No urgent active requests are open right now.
          </motion.div>
        )}

        {/* Live Counter */}
        <motion.div
          className="mt-12 text-center"
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 1 } : {}}
          transition={{ delay: 0.8 }}
        >
          <div className="inline-flex items-center gap-3 bg-muted rounded-full px-6 py-3">
            <motion.span
              className="w-3 h-3 bg-critical rounded-full"
              animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <span className="text-muted-foreground">
              <strong className="text-foreground">{activeTotal} active requests</strong> across the country
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
