import { AlertTriangle, Zap, MapPin, Bell, Shield, Calendar, Filter, Clock, Info, Target } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';

export function About() {
    const { ref, isVisible } = useScrollAnimation(0.1);

    const problems = [
        {
            icon: AlertTriangle,
            title: 'No Centralized Visibility',
            description: 'Hospitals, blood banks, and donors operate in silos with no unified view of availability.',
        },
        {
            icon: Clock,
            title: 'Outdated Donor Records',
            description: 'Blood banks rely on spreadsheets and phone lists that quickly become obsolete.',
        },
        {
            icon: Bell,
            title: 'Inefficient Communication',
            description: 'Emergency coordination happens through personal networks and word of mouth.',
        },
        {
            icon: MapPin,
            title: 'Geographic Mismatch',
            description: 'Compatible donors nearby remain uncontacted while families search across the city.',
        },
    ];

    const solutions = [
        {
            icon: Zap,
            title: 'Real-Time Donor Matching',
            description: 'Instant identification of compatible donors based on blood group, location, and availability.',
            color: 'from-primary to-accent',
        },
        {
            icon: MapPin,
            title: 'Location-Based Search',
            description: 'Surface donors closest to the requesting hospital, reducing travel time and increasing response rates.',
            color: 'from-info to-info/70',
        },
        {
            icon: Bell,
            title: 'Instant Emergency Broadcasts',
            description: 'One-click emergency requests broadcast immediately to all eligible donors in the area.',
            color: 'from-warning to-warning/70',
        },
        {
            icon: Shield,
            title: 'Verified Donor Network',
            description: 'Every donor undergoes verification to ensure identity and blood type accuracy.',
            color: 'from-success to-success/70',
        },
        {
            icon: Calendar,
            title: 'Blood Camp Coordination',
            description: 'Schedule events, register participants, and track collections within a single platform.',
            color: 'from-accent to-primary',
        },
        {
            icon: Filter,
            title: 'Smart Filtering',
            description: 'Donors update availability status, ensuring only eligible donors are contacted during emergencies.',
            color: 'from-info to-accent',
        },
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
            },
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
        <section id="about" className="py-24 lg:py-32 relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute inset-0 opacity-30">
                <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
            </div>

            <div ref={ref} className="container mx-auto px-4 lg:px-8 relative z-10">
                {/* Section Header */}
                <motion.div
                    className="text-center max-w-3xl mx-auto mb-20"
                    initial={{ opacity: 0, y: 30 }}
                    animate={isVisible ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6 }}
                >
                    <motion.span
                        className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm uppercase tracking-wider px-4 py-2 rounded-full mb-6"
                        whileHover={{ scale: 1.05 }}
                    >
                        <Info className="w-4 h-4" />
                        About RedConnect
                    </motion.span>
                    <h2 className="text-3xl lg:text-5xl font-display font-bold text-foreground mb-6">
                        Bridging the Gap Between{' '}
                        <span className="text-primary relative">
                            Need and Supply
                            <motion.span
                                className="absolute -bottom-2 left-0 w-full h-1 bg-primary/30 rounded-full"
                                initial={{ scaleX: 0 }}
                                animate={isVisible ? { scaleX: 1 } : {}}
                                transition={{ delay: 0.5, duration: 0.8 }}
                            />
                        </span>
                    </h2>
                    <p className="text-lg text-muted-foreground leading-relaxed">
                        RedConnect is a real-time blood donation and emergency coordination platform designed to
                        eliminate the friction between those who need blood and those who can give it.
                    </p>
                </motion.div>

                {/* The Problem Section */}
                <motion.div
                    className="mb-24"
                    initial={{ opacity: 0 }}
                    animate={isVisible ? { opacity: 1 } : {}}
                    transition={{ delay: 0.2 }}
                >
                    <motion.div
                        className="flex items-center gap-3 mb-8"
                        initial={{ opacity: 0, x: -20 }}
                        animate={isVisible ? { opacity: 1, x: 0 } : {}}
                        transition={{ delay: 0.3 }}
                    >
                        <div className="w-12 h-12 bg-destructive/10 rounded-xl flex items-center justify-center">
                            <Target className="w-6 h-6 text-destructive" />
                        </div>
                        <h3 className="text-2xl lg:text-3xl font-bold text-foreground">The Problem</h3>
                    </motion.div>

                    {/* Problem Description */}
                    <motion.div
                        className="bg-card rounded-3xl border border-border p-8 lg:p-10 mb-10"
                        initial={{ opacity: 0, y: 20 }}
                        animate={isVisible ? { opacity: 1, y: 0 } : {}}
                        transition={{ delay: 0.4 }}
                    >
                        <p className="text-lg text-muted-foreground leading-relaxed mb-6">
                            Every two seconds, someone in the world needs blood. Yet despite advances in medical technology,
                            the process of finding and coordinating blood donations during emergencies remains largely
                            manual, fragmented, and inefficient.
                        </p>
                        <p className="text-lg text-muted-foreground leading-relaxed">
                            Consider a common scenario: a patient arrives at a hospital following a severe road accident.
                            They need four units of B-negative blood—a type found in less than 2% of the population.
                            The hospital's blood bank is depleted. What follows is a cascade of phone calls, messages,
                            and frantic coordination. Hours pass. In emergencies, hours can mean the difference between
                            recovery and tragedy.
                        </p>
                    </motion.div>

                    {/* Problem Cards */}
                    <motion.div
                        className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
                        variants={containerVariants}
                        initial="hidden"
                        animate={isVisible ? "visible" : "hidden"}
                    >
                        {problems.map((problem) => (
                            <motion.div
                                key={problem.title}
                                className="bg-card rounded-2xl p-6 border border-border hover:border-destructive/30 transition-all duration-300 group"
                                variants={itemVariants}
                                whileHover={{ y: -5, boxShadow: "0 15px 30px -10px rgba(0,0,0,0.1)" }}
                            >
                                <div className="w-12 h-12 bg-destructive/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-destructive/15 transition-colors">
                                    <problem.icon className="w-6 h-6 text-destructive" />
                                </div>
                                <h4 className="text-lg font-semibold text-foreground mb-2">{problem.title}</h4>
                                <p className="text-muted-foreground text-sm leading-relaxed">{problem.description}</p>
                            </motion.div>
                        ))}
                    </motion.div>
                </motion.div>

                {/* The Solution Section */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={isVisible ? { opacity: 1 } : {}}
                    transition={{ delay: 0.5 }}
                >
                    <motion.div
                        className="flex items-center gap-3 mb-8"
                        initial={{ opacity: 0, x: -20 }}
                        animate={isVisible ? { opacity: 1, x: 0 } : {}}
                        transition={{ delay: 0.6 }}
                    >
                        <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center">
                            <Zap className="w-6 h-6 text-success" />
                        </div>
                        <h3 className="text-2xl lg:text-3xl font-bold text-foreground">The Solution</h3>
                    </motion.div>

                    {/* Solution Description */}
                    <motion.div
                        className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-3xl border border-primary/10 p-8 lg:p-10 mb-10"
                        initial={{ opacity: 0, y: 20 }}
                        animate={isVisible ? { opacity: 1, y: 0 } : {}}
                        transition={{ delay: 0.7 }}
                    >
                        <p className="text-lg text-foreground leading-relaxed mb-6">
                            RedConnect creates a verified, searchable network of donors that hospitals, blood banks,
                            and organizers can access instantly. When an emergency request is raised, the system
                            identifies compatible donors based on blood group, location, and availability—then
                            notifies them immediately through push notifications and SMS alerts.
                        </p>
                        <p className="text-lg text-muted-foreground leading-relaxed">
                            By digitizing coordination and automating matching, RedConnect compresses the time
                            between a blood request and donor arrival. What previously took hours of manual effort
                            can now happen in minutes. For critical patients, this acceleration can be life-changing.
                        </p>
                    </motion.div>

                    {/* Solution Cards */}
                    <motion.div
                        className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                        variants={containerVariants}
                        initial="hidden"
                        animate={isVisible ? "visible" : "hidden"}
                    >
                        {solutions.map((solution, index) => (
                            <motion.div
                                key={solution.title}
                                className="relative bg-card rounded-2xl p-6 border border-border hover:border-primary/30 transition-all duration-300 group overflow-hidden"
                                variants={itemVariants}
                                whileHover={{ y: -5, boxShadow: "0 20px 40px -15px rgba(0,0,0,0.1)" }}
                            >
                                {/* Gradient Accent */}
                                <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${solution.color}`} />

                                <div className={`w-12 h-12 bg-gradient-to-br ${solution.color} rounded-xl flex items-center justify-center mb-4 shadow-lg`}>
                                    <solution.icon className="w-6 h-6 text-white" />
                                </div>
                                <h4 className="text-lg font-semibold text-foreground mb-2">{solution.title}</h4>
                                <p className="text-muted-foreground text-sm leading-relaxed">{solution.description}</p>

                                {/* Hover Glow */}
                                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 rounded-2xl" />
                            </motion.div>
                        ))}
                    </motion.div>
                </motion.div>

                {/* Closing Statement */}
                <motion.div
                    className="text-center max-w-3xl mx-auto mt-20"
                    initial={{ opacity: 0, y: 30 }}
                    animate={isVisible ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 0.9 }}
                >
                    <div className="bg-secondary/50 rounded-3xl p-8 lg:p-10 border border-border">
                        <p className="text-lg lg:text-xl text-foreground leading-relaxed font-medium mb-4">
                            RedConnect is not a replacement for blood banks or hospital infrastructure.
                            It is a coordination layer—a system that makes existing resources more accessible,
                            more responsive, and more effective.
                        </p>
                        <p className="text-muted-foreground leading-relaxed">
                            By connecting donors, hospitals, and organizers through a shared platform,
                            RedConnect transforms blood donation from a reactive, fragmented process
                            into a coordinated, real-time network.
                        </p>
                        <motion.div
                            className="mt-6 pt-6 border-t border-border"
                            initial={{ opacity: 0 }}
                            animate={isVisible ? { opacity: 1 } : {}}
                            transition={{ delay: 1.1 }}
                        >
                            <p className="text-primary font-semibold text-lg">
                                The technology is straightforward. The impact is not.
                            </p>
                        </motion.div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
