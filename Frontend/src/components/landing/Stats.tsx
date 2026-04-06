
import { Heart, Users, Building2, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation, useCountAnimation } from '@/hooks/useScrollAnimation';
import { View } from "@react-three/drei";
import { StatsScene } from "./scenes/StatsScene";

interface StatItemProps {
  icon: React.ElementType;
  endValue: number;
  suffix: string;
  label: string;
  description: string;
  isVisible: boolean;
  index: number;
}

function StatItem({ icon: Icon, endValue, suffix, label, description, isVisible, index }: StatItemProps) {
  const count = useCountAnimation(endValue, 2500, isVisible);

  return (
    <motion.div
      className="text-center group"
      initial={{ opacity: 0, y: 50 }}
      animate={isVisible ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.15, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-sm border border-white/10"
        whileHover={{ scale: 1.1, rotate: 5 }}
        transition={{ type: "spring", stiffness: 400 }}
      >
        <Icon className="w-8 h-8 text-white" />
      </motion.div>
      <motion.p
        className="text-4xl lg:text-5xl xl:text-6xl font-display font-bold text-white mb-2"
        initial={{ scale: 0.5 }}
        animate={isVisible ? { scale: 1 } : {}}
        transition={{ duration: 0.5, delay: index * 0.15 + 0.3, type: "spring" }}
      >
        {count.toLocaleString()}{suffix}
      </motion.p>
      <p className="text-lg font-semibold text-white mb-1">{label}</p>
      <p className="text-white/60 text-sm">{description}</p>
    </motion.div>
  );
}

export function Stats() {
  const { ref, isVisible } = useScrollAnimation(0.3);

  const stats = [
    {
      icon: Heart,
      endValue: 12500,
      suffix: '+',
      label: 'Lives Saved',
      description: 'Through successful blood donations',
    },
    {
      icon: Users,
      endValue: 50000,
      suffix: '+',
      label: 'Registered Donors',
      description: 'And growing every day',
    },
    {
      icon: Building2,
      endValue: 500,
      suffix: '+',
      label: 'Partner Hospitals',
      description: 'Across the nation',
    },
    {
      icon: MapPin,
      endValue: 200,
      suffix: '+',
      label: 'Cities Covered',
      description: 'Nationwide network',
    },
  ];

  return (
    <section ref={ref} className="py-20 lg:py-28 relative overflow-hidden">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0">
        <View className="w-full h-full">
          <StatsScene />
        </View>
      </div>

      {/* Animated Background Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/90 to-accent/90 z-0 pointer-events-none" />

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-block text-white/80 font-semibold text-sm uppercase tracking-wider mb-3">
            Our Impact
          </span>
          <h2 className="text-3xl lg:text-4xl font-display font-bold text-white">
            Making a Difference Together
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {stats.map((stat, index) => (
            <StatItem
              key={stat.label}
              icon={stat.icon}
              endValue={stat.endValue}
              suffix={stat.suffix}
              label={stat.label}
              description={stat.description}
              isVisible={isVisible}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
