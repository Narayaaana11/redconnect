import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Search, Filter, MoreVertical, User, Mail, Ban, CheckCircle, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { adminApi, authApi, type ApiUser } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function UsersManagement() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [users, setUsers] = useState<ApiUser[]>([]);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const payload = await adminApi.listUsers(1, 200);
        setUsers(payload.users || []);
      } catch (error) {
        toast({
          title: 'Could not load users',
          description: error instanceof Error ? error.message : 'Please try again.',
        });
      }
    };

    loadUsers();
  }, [toast]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      const derivedStatus = user.availabilityStatus === 'unavailable' ? 'inactive' : 'active';
      if (statusFilter !== 'all' && derivedStatus !== statusFilter) return false;
      if (!query) return true;
      return [user.name, user.email, user.role].filter(Boolean).some((value) => String(value).toLowerCase().includes(query));
    });
  }, [roleFilter, searchQuery, statusFilter, users]);

  const stats = {
    total: users.length,
    donors: users.filter((user) => user.role === 'donor').length,
    receivers: users.filter((user) => user.role === 'receiver' || user.role === 'hospital').length,
    admins: users.filter((user) => user.role === 'admin').length,
  };

  return (
    <DashboardLayout userRole="super_admin" userName="Super Admin">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">Users Management</h1>
            <p className="text-muted-foreground">Manage live platform users and operational access.</p>
          </div>
          <Button disabled>
            <UserPlus className="w-4 h-4 mr-2" />
            Invite Flow Coming Next
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-dashboard text-center"><p className="text-3xl font-bold text-foreground">{stats.total}</p><p className="text-sm text-muted-foreground">Total Users</p></div>
          <div className="card-dashboard text-center"><p className="text-3xl font-bold text-primary">{stats.donors}</p><p className="text-sm text-muted-foreground">Donors</p></div>
          <div className="card-dashboard text-center"><p className="text-3xl font-bold text-info">{stats.receivers}</p><p className="text-sm text-muted-foreground">Receivers & Hospitals</p></div>
          <div className="card-dashboard text-center"><p className="text-3xl font-bold text-warning">{stats.admins}</p><p className="text-sm text-muted-foreground">Admins</p></div>
        </div>

        <div className="card-dashboard">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by name, email, or role" className="pl-10" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full md:w-40"><SelectValue placeholder="Role" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="donor">Donor</SelectItem>
                <SelectItem value="receiver">Receiver</SelectItem>
                <SelectItem value="hospital">Hospital</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-40"><Filter className="w-4 h-4 mr-2" /><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="card-dashboard overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">User</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Role</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Joined</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const inactive = user.availabilityStatus === 'unavailable';
                  return (
                    <tr key={user._id} className="border-b border-border/50 hover:bg-muted/50 transition-colors">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <User className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{user.name || 'Unnamed user'}</p>
                            <p className="text-xs text-muted-foreground">{user.email || 'No email'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4"><span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">{user.role || 'unknown'}</span></td>
                      <td className="py-4 px-4">
                        {inactive ? (
                          <span className="badge-unavailable"><Ban className="w-3 h-3" /> Inactive</span>
                        ) : (
                          <span className="badge-available"><CheckCircle className="w-3 h-3" /> Active</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-sm text-muted-foreground">{user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN') : 'N/A'}</td>
                      <td className="py-4 px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem disabled>
                              <Mail className="w-4 h-4 mr-2" />
                              {user.email || 'No email'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
