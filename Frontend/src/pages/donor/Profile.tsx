import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { User, MapPin, Droplets, Shield, Edit2, Save, Copy, CheckCircle, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { authApi, donorApi } from '@/lib/api';
import { getAuthUser, setAuthUser } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';

export default function Profile() {
  const { toast } = useToast();
  const authUser = getAuthUser();
  const authName =
    (typeof authUser?.fullName === 'string' && authUser.fullName) ||
    (typeof authUser?.name === 'string' && authUser.name) ||
    'Donor';

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [totalDonations, setTotalDonations] = useState(0);
  const [profile, setProfile] = useState({
    fullName: authName,
    email: typeof authUser?.email === 'string' ? authUser.email : '',
    phone: typeof authUser?.phone === 'string' ? authUser.phone : '',
    dateOfBirth: '',
    gender: typeof authUser?.gender === 'string' ? authUser.gender : 'other',
    bloodGroup: typeof authUser?.bloodGroup === 'string' ? authUser.bloodGroup : '',
    city: typeof authUser?.city === 'string' ? authUser.city : '',
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [userResponse, donationResponse] = await Promise.all([authApi.me(), donorApi.listDonations()]);
        const user = userResponse.user;
        setAuthUser(user);
        setProfile({
          fullName: (typeof user.fullName === 'string' && user.fullName) || (typeof user.name === 'string' ? user.name : ''),
          email: typeof user.email === 'string' ? user.email : '',
          phone: typeof user.phone === 'string' ? user.phone : '',
          dateOfBirth: typeof user.dateOfBirth === 'string' ? user.dateOfBirth.slice(0, 10) : '',
          gender: typeof user.gender === 'string' ? user.gender : 'other',
          bloodGroup: typeof user.bloodGroup === 'string' ? user.bloodGroup : '',
          city: typeof user.city === 'string' ? user.city : '',
        });
        setTotalDonations(donationResponse.donations?.length || 0);
      } catch (error) {
        toast({
          title: 'Could not load profile',
          description: error instanceof Error ? error.message : 'Please try again.',
        });
      }
    };

    loadProfile();
  }, [toast]);

  const donorId = useMemo(() => {
    const id =
      (typeof authUser?._id === 'string' && authUser._id) ||
      (typeof authUser?.id === 'string' && authUser.id) ||
      'NEW';
    return `RCD-${id.slice(-6).toUpperCase()}`;
  }, [authUser]);

  const donorLevel = totalDonations >= 10 ? 'Gold' : totalDonations >= 5 ? 'Silver' : 'Starter';

  const saveProfile = async () => {
    setIsSaving(true);
    try {
      const response = await authApi.updateMe({
        fullName: profile.fullName,
        phone: profile.phone,
        city: profile.city,
        bloodGroup: profile.bloodGroup,
        gender: profile.gender,
        dateOfBirth: profile.dateOfBirth || null,
      });
      setAuthUser(response.user);
      setIsEditing(false);
      toast({
        title: 'Profile updated',
        description: 'Your donor profile has been saved.',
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

  const copyDonorId = async () => {
    await navigator.clipboard.writeText(donorId);
    toast({
      title: 'Copied',
      description: 'Donor ID copied to clipboard.',
    });
  };

  return (
    <DashboardLayout userRole="donor" userName={profile.fullName || authName}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">My Profile</h1>
            <p className="text-muted-foreground">Manage your live donor identity and contact details.</p>
          </div>
          <Button variant={isEditing ? 'default' : 'outline'} onClick={isEditing ? saveProfile : () => setIsEditing(true)} disabled={isSaving}>
            {isEditing ? (
              <>
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </>
            ) : (
              <>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit Profile
              </>
            )}
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <div className="card-dashboard text-center">
              <div className="w-32 h-32 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <span className="text-4xl font-bold text-primary">
                  {(profile.fullName || 'D')
                    .split(' ')
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase()}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-foreground">{profile.fullName || 'Donor'}</h2>
              <p className="text-muted-foreground mb-4">{profile.email || 'No email set'}</p>
              <div className="flex items-center justify-center gap-2 mb-4">
                <span className="blood-group-pill blood-a">{profile.bloodGroup || '--'}</span>
                <span className="px-3 py-1 rounded-full bg-warning/10 text-warning text-sm font-medium flex items-center gap-1">
                  <Award className="w-4 h-4" />
                  {donorLevel}
                </span>
              </div>
            </div>

            <div className="card-dashboard">
              <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Donor ID Card
              </h3>
              <div className="bg-gradient-to-br from-primary to-accent rounded-xl p-4 text-primary-foreground mb-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm opacity-80">DONOR ID</span>
                  <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center">
                    <Droplets className="w-4 h-4" />
                  </div>
                </div>
                <p className="font-mono text-lg font-bold mb-1">{donorId}</p>
                <p className="text-sm opacity-80">{profile.fullName}</p>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={copyDonorId}>
                <Copy className="w-4 h-4 mr-1" />
                Copy Donor ID
              </Button>
            </div>

            <div className="card-dashboard">
              <h3 className="font-semibold text-foreground mb-4">Donation Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Total Donations</span>
                  <span className="font-semibold text-foreground">{totalDonations}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Lives Impacted</span>
                  <span className="font-semibold text-foreground">{totalDonations * 3}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Profile Status</span>
                  <span className="font-semibold text-success">Active</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="card-dashboard">
              <h3 className="font-semibold text-foreground mb-6 flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Personal Information
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="form-label">Full Name</Label>
                  <Input value={profile.fullName} onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))} disabled={!isEditing} />
                </div>
                <div>
                  <Label className="form-label">Email Address</Label>
                  <Input type="email" value={profile.email} disabled />
                </div>
                <div>
                  <Label className="form-label">Phone Number</Label>
                  <Input value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} disabled={!isEditing} />
                </div>
                <div>
                  <Label className="form-label">Date of Birth</Label>
                  <Input type="date" value={profile.dateOfBirth} onChange={(event) => setProfile((current) => ({ ...current, dateOfBirth: event.target.value }))} disabled={!isEditing} />
                </div>
                <div>
                  <Label className="form-label">Gender</Label>
                  <Select value={profile.gender} onValueChange={(value) => setProfile((current) => ({ ...current, gender: value }))} disabled={!isEditing}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="form-label">Blood Group</Label>
                  <Select value={profile.bloodGroup} onValueChange={(value) => setProfile((current) => ({ ...current, bloodGroup: value }))} disabled={!isEditing}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                        <SelectItem key={group} value={group}>
                          {group}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="card-dashboard">
              <h3 className="font-semibold text-foreground mb-6 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                Location
              </h3>
              <div>
                <Label className="form-label">City</Label>
                <Input value={profile.city} onChange={(event) => setProfile((current) => ({ ...current, city: event.target.value }))} disabled={!isEditing} />
              </div>
            </div>

            <div className="card-dashboard">
              <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Privacy & Consent
              </h3>
              <div className="p-4 bg-success/10 rounded-xl flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Consent Active</p>
                  <p className="text-sm text-muted-foreground">
                    Your donor profile can be used for verified request matching, while direct personal details stay protected.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
