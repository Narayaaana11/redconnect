
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Heart, ArrowRight, Phone, Sparkles, Shield, Clock, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { View } from "@react-three/drei";
import { HeartScene } from "./scenes/HeartScene";

export function CTA() {
  const { ref, isVisible } = useScrollAnimation(0.3);

  const stats = [
    { value: '90 Days', label: 'Between donations', icon: Clock },
    { value: '10 Min', label: 'Donation time', icon: Sparkles },
    { value: '3 Lives', label: 'Saved per donation', icon: Heart },
    { value: '18+', label: 'Minimum age', icon: Users },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.9 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.5, ease: "easeOut" as const },
    },
  };

  return (
    <section ref={ref} className="py-24 lg:py-32 bg-background">
      <div className="container mx-auto px-4 lg:px-8">
        <motion.div
          className="relative overflow-hidden rounded-[2.5rem] hero-gradient p-8 lg:p-16"
          initial={{ opacity: 0, y: 50 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          {/* 3D Heart Element */}
          <div className="absolute top-0 right-0 w-[400px] h-[400px] z-0 opacity-50 pointer-events-none translate-x-1/4 -translate-y-1/4">
            <View className="w-full h-full">
              <HeartScene />
            </View>
          </div>

          {/* Background Elements */}
          <motion.div
            className="absolute bottom-20 left-10 text-white/10"
            animate={{ y: [10, -10, 10], rotate: [0, -15, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <Heart className="w-12 h-12 fill-current" />
          </motion.div>

          <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <motion.div
              className="text-white relative z-10"
              initial={{ opacity: 0, x: -50 }}
              animate={isVisible ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h2 className="text-4xl lg:text-6xl font-display font-bold mb-6 leading-tight tracking-tight">
                Ready to Save Lives?
              </h2>

              <p className="text-xl text-white/90 mb-10 leading-relaxed max-w-lg font-light">
                Join thousands of donors making a difference.
                <br />
                <span className="font-medium">One donation can save up to 3 lives.</span>
              </p>

              <div className="flex flex-col sm:flex-row gap-5">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button size="lg" className="h-14 px-8 text-lg bg-white text-primary hover:bg-white/90 shadow-xl rounded-full font-bold" asChild>
                    <Link to="/register">
                      Register Now
                    </Link>
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button size="lg" variant="outline" className="h-14 px-8 text-lg text-white border-2 border-white/20 hover:bg-white/10 rounded-full" asChild>
                    <Link to="/contact">
                      Contact Us
                    </Link>
                  </Button>
                </motion.div>
              </div>

              {/* Trust Badges - Simplified */}
              <div className="flex items-center gap-8 mt-12 pt-8 border-t border-white/10 opacity-80">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5" />
                  <span className="font-medium">Secure Platform</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5" />
                  <span className="font-medium">Verified Community</span>
                </div>
              </div>
            </motion.div>

            {/* Right Content - Stats Grid */}
            <motion.div
              className="grid grid-cols-2 gap-4"
              variants={containerVariants}
              initial="hidden"
              animate={isVisible ? "visible" : "hidden"}
            >
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  variants={itemVariants}
                  className="group"
                  custom={index}
                >
                  <motion.div
                    className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 h-full"
                    whileHover={{
                      scale: 1.05,
                      backgroundColor: "rgba(255,255,255,0.15)",
                      boxShadow: "0 20px 40px -15px rgba(0,0,0,0.3)"
                    }}
                  >
                    <stat.icon className="w-6 h-6 text-white/60 mb-3" />
                    <p className="text-2xl lg:text-3xl font-bold text-white mb-1">{stat.value}</p>
                    <p className="text-white/60 text-sm">{stat.label}</p>
                  </motion.div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
