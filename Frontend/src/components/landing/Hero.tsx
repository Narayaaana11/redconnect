import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Heart, Users, Clock, Shield, ArrowRight, Play, Droplets, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

export function Hero() {
  const stats = [
    { value: '50K+', label: 'Active Donors', icon: Users },
    { value: '24/7', label: 'Emergency Support', icon: Clock },
    { value: '100%', label: 'Secure & Private', icon: Shield },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" as const },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.9, x: 50 },
    visible: {
      opacity: 1,
      scale: 1,
      x: 0,
      transition: { duration: 0.8, ease: "easeOut" as const, delay: 0.4 },
    },
  };

  return (
    <section className="relative min-h-[95vh] flex items-center overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 hero-gradient">
        {/* Animated Circles */}
        <motion.div
          className="absolute top-20 left-10 w-96 h-96 rounded-full border border-white/10"
          animate={{ rotate: 360 }}
          transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute bottom-20 right-10 w-72 h-72 rounded-full border border-white/10"
          animate={{ rotate: -360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute top-1/3 right-1/4 w-48 h-48 rounded-full bg-white/5"
          animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-1/3 left-1/4 w-32 h-32 rounded-full bg-white/5"
          animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
        />
        
        {/* Floating Blood Drops */}
        <motion.div
          className="absolute top-1/4 left-[15%] opacity-20"
          animate={{ y: [-10, 10, -10] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          <Droplets className="w-8 h-8 text-white" />
        </motion.div>
        <motion.div
          className="absolute top-1/2 right-[10%] opacity-20"
          animate={{ y: [-10, 10, -10] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        >
          <Heart className="w-10 h-10 text-white fill-current" />
        </motion.div>
        <motion.div
          className="absolute bottom-1/4 left-[20%] opacity-15"
          animate={{ y: [-10, 10, -10] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        >
          <Activity className="w-12 h-12 text-white" />
        </motion.div>
      </div>

      <div className="container mx-auto px-4 lg:px-8 py-16 lg:py-24 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Content */}
          <motion.div
            className="text-white space-y-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/20"
              variants={itemVariants}
            >
              <motion.span
                className="w-2.5 h-2.5 bg-emerald-400 rounded-full"
                animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span className="text-sm font-medium">1,247 donors available now</span>
            </motion.div>

            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-display font-bold leading-[1.1]"
              variants={itemVariants}
            >
              Every Drop of Blood{' '}
              <motion.span
                className="relative inline-block"
                whileHover={{ scale: 1.02 }}
              >
                <span className="bg-gradient-to-r from-white via-red-100 to-white bg-clip-text text-transparent">
                  Saves a Life
                </span>
                <motion.span
                  className="absolute -bottom-2 left-0 w-full h-1 bg-white/30 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 1, duration: 0.8 }}
                />
              </motion.span>
            </motion.h1>

            <motion.p
              className="text-lg lg:text-xl text-white/80 max-w-lg leading-relaxed"
              variants={itemVariants}
            >
              RedConnect connects blood donors with patients in need. Join our community of 
              lifesavers and help ensure no one dies due to blood shortage.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row gap-4"
              variants={itemVariants}
            >
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button size="xl" className="bg-white text-primary hover:bg-white/90 shadow-xl" asChild>
                  <Link to="/register">
                    Become a Donor
                    <motion.span
                      className="ml-2"
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <ArrowRight className="w-5 h-5" />
                    </motion.span>
                  </Link>
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button size="xl" variant="ghost" className="text-white hover:bg-white/10 gap-3 border border-white/20">
                  <motion.div
                    className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center"
                    whileHover={{ scale: 1.1 }}
                  >
                    <Play className="w-4 h-4 ml-0.5 fill-current" />
                  </motion.div>
                  Watch How It Works
                </Button>
              </motion.div>
            </motion.div>

            {/* Stats */}
            <motion.div
              className="grid grid-cols-3 gap-6 pt-8 border-t border-white/10"
              variants={itemVariants}
            >
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  className="space-y-1"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 + index * 0.1 }}
                >
                  <stat.icon className="w-5 h-5 text-white/60 mb-2" />
                  <p className="text-2xl lg:text-3xl font-bold">{stat.value}</p>
                  <p className="text-sm text-white/60">{stat.label}</p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right Content - Hero Card */}
          <motion.div
            className="relative"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl"
              whileHover={{ boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)" }}
            >
              <div className="text-center mb-8">
                <motion.div
                  className="w-20 h-20 mx-auto rounded-2xl bg-white flex items-center justify-center mb-4 shadow-xl"
                  whileHover={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <Heart className="w-10 h-10 text-primary fill-current" />
                </motion.div>
                <h3 className="text-xl font-semibold text-white mb-2">Need Blood Urgently?</h3>
                <p className="text-white/70">Find compatible donors near you in minutes</p>
              </div>

              <div className="space-y-4">
                <div className="bg-white/10 rounded-xl p-4">
                  <label className="text-sm text-white/60 mb-3 block">Select Blood Group</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group, index) => (
                      <motion.button
                        key={group}
                        className="bg-white/10 hover:bg-white/25 text-white py-2.5 rounded-lg text-sm font-medium transition-colors border border-white/10 hover:border-white/30"
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.6 + index * 0.05 }}
                      >
                        {group}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <motion.div
                  className="bg-white/10 rounded-xl p-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                >
                  <label className="text-sm text-white/60 mb-2 block">Your Location</label>
                  <input
                    type="text"
                    placeholder="Enter city or use GPS"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition-all"
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 }}
                >
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Button className="w-full bg-white text-primary hover:bg-white/90 font-semibold py-6 shadow-lg" asChild>
                      <Link to="/request-blood">
                        Find Donors Now
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Link>
                    </Button>
                  </motion.div>
                </motion.div>
              </div>
            </motion.div>

            {/* Floating Cards */}
            <motion.div
              className="absolute -left-8 top-1/4 bg-white rounded-xl p-4 shadow-xl hidden lg:block"
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.2, duration: 0.5 }}
              whileHover={{ scale: 1.05, y: -5 }}
            >
              <motion.div
                animate={{ y: [-5, 5, -5] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <div className="flex items-center gap-3">
                  <div className="blood-group-pill blood-a text-sm w-10 h-10">A+</div>
                  <div>
                    <p className="font-semibold text-foreground">Donor Found</p>
                    <p className="text-sm text-muted-foreground">2.3 km away</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            <motion.div
              className="absolute -right-4 bottom-1/4 bg-white rounded-xl p-4 shadow-xl hidden lg:block"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.4, duration: 0.5 }}
              whileHover={{ scale: 1.05, y: -5 }}
            >
              <motion.div
                animate={{ y: [-5, 5, -5] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Verified</p>
                    <p className="text-sm text-muted-foreground">100% Safe</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* New floating element */}
            <motion.div
              className="absolute -right-8 top-10 bg-gradient-to-br from-success to-success/80 text-white rounded-xl p-3 shadow-xl hidden lg:block"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.6, type: "spring" }}
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <motion.div
                animate={{ y: [-3, 3, -3] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
              >
                <Activity className="w-6 h-6" />
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
      >
        <motion.div
          className="w-6 h-10 border-2 border-white/30 rounded-full flex items-start justify-center p-1"
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <motion.div
            className="w-1.5 h-3 bg-white/50 rounded-full"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.div>
      </motion.div>
    </section>
  );
}
