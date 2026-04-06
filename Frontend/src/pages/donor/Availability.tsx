import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { CheckCircle, Clock, AlertCircle, Calendar, Bell, MapPin, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { authApi } from '@/lib/api';
import { getAuthUser, setAuthUser } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';

type AvailabilityStatus = 'available' | 'temporarily_unavailable' | 'emergency_only';

export default function Availability() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const userName =
    (typeof authUser?.fullName === 'string' && authUser.fullName) ||
    (typeof authUser?.name === 'string' && authUser.name) ||
    'Donor';

  const [status, setStatus] = useState<AvailabilityStatus>('available');
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    urgentAlerts: true,
    weeklyDigest: true,
    maxDistance: '25',
    unavailableUntil: '',
    unavailableReason: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { user } = await authApi.me();
        setAuthUser(user);
        setStatus((user.availabilityStatus as AvailabilityStatus) || 'available');
        setSettings({
          emailNotifications: Boolean(user.notificationPreferences?.emailNotifications ?? true),
          smsNotifications: Boolean(user.notificationPreferences?.smsNotifications ?? false),
          urgentAlerts: Boolean(user.notificationPreferences?.urgentAlerts ?? true),
          weeklyDigest: Boolean(user.notificationPreferences?.weeklyDigest ?? true),
          maxDistance: String(user.maxDistanceKm ?? 25),
          unavailableUntil:
            typeof user.unavailableUntil === 'string' ? user.unavailableUntil.slice(0, 10) : '',
          unavailableReason: typeof user.unavailableReason === 'string' ? user.unavailableReason : '',
        });
      } catch (error) {
        toast({
          title: 'Could not load preferences',
          description: error instanceof Error ? error.message : 'Please try again.',
        });
      }
    };

    loadProfile();
  }, [toast]);

  const savePreferences = async () => {
    setIsSaving(true);
    try {
      const response = await authApi.updateMe({
        availabilityStatus: status,
        unavailableUntil: settings.unavailableUntil || null,
        unavailableReason: settings.unavailableReason,
        maxDistanceKm: Number(settings.maxDistance),
        notificationPreferences: {
          emailNotifications: settings.emailNotifications,
          smsNotifications: settings.smsNotifications,
          urgentAlerts: settings.urgentAlerts,
          weeklyDigest: settings.weeklyDigest,
        },
      });
      setAuthUser(response.user);
      toast({
        title: 'Preferences saved',
        description: 'Your donor availability settings are now updated.',
      });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const statusOptions = [
    {
      value: 'available' as const,
      label: 'Available',
      description: 'Receive all donation requests matching your profile',
      icon: CheckCircle,
      color: 'text-success',
      bgColor: 'bg-success/10',
      borderColor: 'border-success',
    },
    {
      value: 'temporarily_unavailable' as const,
      label: 'Temporarily Unavailable',
      description: 'Pause requests until a selected return date',
      icon: Clock,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning',
    },
    {
      value: 'emergency_only' as const,
      label: 'Emergency Only',
      description: 'Only receive high-priority donation requests',
      icon: AlertCircle,
      color: 'text-critical',
      bgColor: 'bg-critical/10',
      borderColor: 'border-critical',
    },
  ];

  return (
    <DashboardLayout userRole="donor" userName={userName}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">Availability Settings</h1>
          <p className="text-muted-foreground">Control when and how you receive donation requests.</p>
        </div>

        <div className="card-dashboard">
          <h2 className="text-lg font-semibold text-foreground mb-4">Current Status</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setStatus(option.value)}
                className={`p-4 rounded-xl text-left transition-all border-2 ${
                  status === option.value
                    ? `${option.bgColor} ${option.borderColor}`
                    : 'bg-muted/50 border-transparent hover:border-border'
                }`}
              >
                <option.icon className={`w-6 h-6 mb-3 ${option.color}`} />
                <p className="font-semibold text-foreground mb-1">{option.label}</p>
                <p className="text-sm text-muted-foreground">{option.description}</p>
              </button>
            ))}
          </div>
        </div>

        {status === 'temporarily_unavailable' && (
          <div className="card-dashboard">
            <h2 className="text-lg font-semibold text-foreground mb-4">Unavailability Period</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="form-label">Resume Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="date"
                    value={settings.unavailableUntil}
                    onChange={(event) => setSettings((current) => ({ ...current, unavailableUntil: event.target.value }))}
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <Label className="form-label">Reason</Label>
                <Select
                  value={settings.unavailableReason}
                  onValueChange={(value) => setSettings((current) => ({ ...current, unavailableReason: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="travel">Traveling</SelectItem>
                    <SelectItem value="health">Health reasons</SelectItem>
                    <SelectItem value="recent_donation">Recent donation</SelectItem>
                    <SelectItem value="personal">Personal reasons</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4">
              <Label className="form-label">Additional Notes</Label>
              <Textarea
                value={settings.unavailableReason}
                onChange={(event) => setSettings((current) => ({ ...current, unavailableReason: event.target.value }))}
                rows={3}
              />
            </div>
          </div>
        )}

        <div className="card-dashboard">
          <h2 className="text-lg font-semibold text-foreground mb-6">Notification Preferences</h2>
          <div className="space-y-6">
            {[
              ['emailNotifications', 'Email Notifications', 'Receive donation requests by email'],
              ['smsNotifications', 'SMS Notifications', 'Get text alerts for important requests'],
              ['urgentAlerts', 'Urgent Alerts', 'Always notify for critical emergencies'],
              ['weeklyDigest', 'Weekly Digest', 'Receive area demand summaries each week'],
            ].map(([key, label, description]) => (
              <div key={key} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{label}</p>
                    <p className="text-sm text-muted-foreground">{description}</p>
                  </div>
                </div>
                <Switch
                  checked={settings[key as keyof typeof settings] as boolean}
                  onCheckedChange={(checked) => setSettings((current) => ({ ...current, [key]: checked }))}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="card-dashboard">
          <h2 className="text-lg font-semibold text-foreground mb-4">Location Preferences</h2>
          <div>
            <Label className="form-label">Maximum Travel Distance</Label>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="number"
                  min="1"
                  max="500"
                  value={settings.maxDistance}
                  onChange={(event) => setSettings((current) => ({ ...current, maxDistance: event.target.value }))}
                  className="pl-10"
                />
              </div>
              <span className="text-muted-foreground">km</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button size="lg" onClick={savePreferences} disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
