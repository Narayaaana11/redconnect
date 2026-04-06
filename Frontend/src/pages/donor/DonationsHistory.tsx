import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { 
  Droplets, 
  CheckCircle, 
  Calendar, 
  MapPin, 
  Download,
  Filter,
  Search,
  Award,
  TrendingUp,
  Heart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function DonationsHistory() {
  const donations = [
    { id: '1', date: 'Dec 15, 2024', location: 'City General Hospital', city: 'New York', units: 1, verified: true, type: 'Whole Blood', campName: 'Holiday Blood Drive' },
    { id: '2', date: 'Sep 10, 2024', location: 'Red Cross Center', city: 'New York', units: 1, verified: true, type: 'Whole Blood', campName: 'Community Drive' },
    { id: '3', date: 'Jun 5, 2024', location: 'Memorial Hospital', city: 'Brooklyn', units: 1, verified: true, type: 'Platelets', campName: 'Summer Blood Camp' },
    { id: '4', date: 'Mar 1, 2024', location: 'City General Hospital', city: 'New York', units: 1, verified: true, type: 'Whole Blood', campName: 'Emergency Drive' },
    { id: '5', date: 'Dec 2, 2023', location: 'Community Center', city: 'Queens', units: 1, verified: true, type: 'Whole Blood', campName: 'Winter Blood Drive' },
    { id: '6', date: 'Sep 15, 2023', location: 'Red Cross Center', city: 'New York', units: 1, verified: true, type: 'Plasma', campName: 'Plasma Drive' },
    { id: '7', date: 'Jun 20, 2023', location: 'City General Hospital', city: 'New York', units: 1, verified: true, type: 'Whole Blood', campName: 'Summer Special' },
    { id: '8', date: 'Mar 10, 2023', location: 'Memorial Hospital', city: 'Brooklyn', units: 1, verified: true, type: 'Whole Blood', campName: 'Spring Drive' },
  ];

  const stats = {
    totalDonations: donations.length,
    livesImpacted: donations.length * 3,
    totalUnits: donations.reduce((acc, d) => acc + d.units, 0),
    currentStreak: 4
  };

  return (
    <DashboardLayout userRole="donor" userName="John Doe">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">
              Donation History
            </h1>
            <p className="text-muted-foreground">
              Track your lifesaving contributions over time
            </p>
          </div>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Download Certificate
          </Button>
        </motion.div>

        {/* Stats Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-dashboard text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-primary/10 flex items-center justify-center">
              <Droplets className="w-6 h-6 text-primary" />
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.totalDonations}</p>
            <p className="text-sm text-muted-foreground">Total Donations</p>
          </div>
          <div className="card-dashboard text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-accent/10 flex items-center justify-center">
              <Heart className="w-6 h-6 text-accent" />
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.livesImpacted}</p>
            <p className="text-sm text-muted-foreground">Lives Impacted</p>
          </div>
          <div className="card-dashboard text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-success/10 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-success" />
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.totalUnits}</p>
            <p className="text-sm text-muted-foreground">Units Donated</p>
          </div>
          <div className="card-dashboard text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-warning/10 flex items-center justify-center">
              <Award className="w-6 h-6 text-warning" />
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.currentStreak}</p>
            <p className="text-sm text-muted-foreground">Year Streak</p>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div variants={itemVariants} className="card-dashboard">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by location or camp name..." className="pl-10" />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
                <SelectItem value="2023">2023</SelectItem>
                <SelectItem value="2022">2022</SelectItem>
              </SelectContent>
            </Select>
            <Select defaultValue="all">
              <SelectTrigger className="w-full md:w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="whole">Whole Blood</SelectItem>
                <SelectItem value="platelets">Platelets</SelectItem>
                <SelectItem value="plasma">Plasma</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Timeline */}
        <motion.div variants={itemVariants} className="relative">
          {/* Timeline Line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border hidden md:block" />
          
          <div className="space-y-4">
            {donations.map((donation, index) => (
              <motion.div
                key={donation.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="relative md:pl-16"
              >
                {/* Timeline Dot */}
                <div className="absolute left-4 top-6 w-4 h-4 rounded-full bg-primary border-4 border-background hidden md:block" />
                
                <div className="card-dashboard hover:shadow-md transition-shadow">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Droplets className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground">{donation.campName}</h3>
                          {donation.verified && (
                            <CheckCircle className="w-4 h-4 text-success" />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {donation.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {donation.location}, {donation.city}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="inline-block px-3 py-1 bg-muted rounded-full text-sm font-medium text-foreground">
                          {donation.type}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-primary">{donation.units} Unit</p>
                        <p className="text-xs text-muted-foreground">{donation.units * 3} lives saved</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
