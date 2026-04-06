import { motion } from 'framer-motion';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { 
  MapPin, 
  Calendar, 
  Users, 
  Clock, 
  Search,
  Filter,
  ArrowRight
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
import { Link } from 'react-router-dom';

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

interface Camp {
  id: string;
  name: string;
  organizer: string;
  date: string;
  time: string;
  location: string;
  city: string;
  distance: string;
  availableSlots: number;
  totalSlots: number;
  bloodTypesNeeded: string[];
}

export default function BloodCamps() {
  const camps: Camp[] = [
    { id: '1', name: 'Holiday Blood Drive 2025', organizer: 'City General Hospital', date: 'Feb 15, 2025', time: '9:00 AM - 5:00 PM', location: 'Downtown Community Center', city: 'New York', distance: '2.3 km', availableSlots: 33, totalSlots: 100, bloodTypesNeeded: ['O-', 'A+', 'B-'] },
    { id: '2', name: 'Corporate Wellness Drive', organizer: 'Red Cross NYC', date: 'Feb 20, 2025', time: '10:00 AM - 4:00 PM', location: 'Tech Park Building A', city: 'Manhattan', distance: '4.1 km', availableSlots: 18, totalSlots: 50, bloodTypesNeeded: ['All Types'] },
    { id: '3', name: 'Community Health Fair', organizer: 'Memorial Hospital', date: 'Feb 25, 2025', time: '8:00 AM - 6:00 PM', location: 'Brooklyn Community Center', city: 'Brooklyn', distance: '6.5 km', availableSlots: 75, totalSlots: 150, bloodTypesNeeded: ['O+', 'AB-'] },
    { id: '4', name: 'University Blood Drive', organizer: 'NYU Medical Center', date: 'Mar 1, 2025', time: '11:00 AM - 5:00 PM', location: 'NYU Student Center', city: 'New York', distance: '3.8 km', availableSlots: 40, totalSlots: 80, bloodTypesNeeded: ['All Types'] },
    { id: '5', name: 'Emergency Response Drive', organizer: 'City General Hospital', date: 'Mar 5, 2025', time: '9:00 AM - 7:00 PM', location: 'City General Hospital', city: 'New York', distance: '1.2 km', availableSlots: 95, totalSlots: 200, bloodTypesNeeded: ['O-', 'O+', 'A-', 'B-'] },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="hero-gradient py-20">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-4">
              Find Blood Camps Near You
            </h1>
            <p className="text-xl text-white/80 max-w-2xl mx-auto">
              Discover upcoming blood donation drives in your area and register to save lives
            </p>
          </motion.div>
        </div>
      </section>

      {/* Search & Filter */}
      <section className="py-8 border-b border-border">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col md:flex-row gap-4"
          >
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by location or camp name..." className="pl-10" />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="w-full md:w-40">
                <MapPin className="w-4 h-4 mr-2" />
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                <SelectItem value="new-york">New York</SelectItem>
                <SelectItem value="brooklyn">Brooklyn</SelectItem>
                <SelectItem value="manhattan">Manhattan</SelectItem>
                <SelectItem value="queens">Queens</SelectItem>
              </SelectContent>
            </Select>
            <Select defaultValue="upcoming">
              <SelectTrigger className="w-full md:w-40">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="this-week">This Week</SelectItem>
                <SelectItem value="this-month">This Month</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Filter className="w-4 h-4 mr-2" />
              More Filters
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Camps List */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
          >
            <div className="flex items-center justify-between">
              <p className="text-muted-foreground">
                Showing <span className="font-medium text-foreground">{camps.length}</span> blood camps
              </p>
            </div>

            <div className="grid gap-6">
              {camps.map((camp, index) => (
                <motion.div
                  key={camp.id}
                  variants={itemVariants}
                  className="card-dashboard hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    <div className="flex-1">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-8 h-8 text-primary" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-foreground mb-1">{camp.name}</h3>
                          <p className="text-sm text-muted-foreground mb-3">Organized by {camp.organizer}</p>
                          
                          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {camp.date}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {camp.time}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {camp.location}, {camp.city}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4 text-primary" />
                              {camp.distance} away
                            </span>
                          </div>

                          <div className="mt-4">
                            <p className="text-xs text-muted-foreground mb-2">Blood types needed:</p>
                            <div className="flex flex-wrap gap-2">
                              {camp.bloodTypesNeeded.map((type) => (
                                <span key={type} className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full font-medium">
                                  {type}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-4">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-foreground">{camp.availableSlots}</p>
                        <p className="text-sm text-muted-foreground">of {camp.totalSlots} slots available</p>
                      </div>
                      <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${((camp.totalSlots - camp.availableSlots) / camp.totalSlots) * 100}%` }}
                        />
                      </div>
                      <Button>
                        Register Now
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl font-display font-bold text-foreground mb-4">
              Want to Organize a Blood Camp?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Partner with RedConnect to organize blood donation drives at your organization, 
              community, or institution.
            </p>
            <Button size="lg" asChild>
              <Link to="/register">
                Become a Partner
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
