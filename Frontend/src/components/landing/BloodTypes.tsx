
import { AlertCircle, Droplet, ArrowRight, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';
import { useState } from 'react';
import { View } from "@react-three/drei";
import { BloodCellsScene } from "./scenes/BloodCellsScene";

export function BloodTypes() {
  const { ref, isVisible } = useScrollAnimation(0.2);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const bloodTypes = [
    { type: 'A+', canDonateTo: ['A+', 'AB+'], canReceiveFrom: ['A+', 'A-', 'O+', 'O-'], population: '35%', color: 'from-red-500 to-red-600' },
    { type: 'A-', canDonateTo: ['A+', 'A-', 'AB+', 'AB-'], canReceiveFrom: ['A-', 'O-'], population: '6%', color: 'from-red-400 to-red-500' },
    { type: 'B+', canDonateTo: ['B+', 'AB+'], canReceiveFrom: ['B+', 'B-', 'O+', 'O-'], population: '8%', color: 'from-blue-500 to-blue-600' },
    { type: 'B-', canDonateTo: ['B+', 'B-', 'AB+', 'AB-'], canReceiveFrom: ['B-', 'O-'], population: '2%', color: 'from-blue-400 to-blue-500' },
    { type: 'AB+', canDonateTo: ['AB+'], canReceiveFrom: ['All'], population: '4%', color: 'from-purple-500 to-purple-600', special: 'Universal Recipient' },
    { type: 'AB-', canDonateTo: ['AB+', 'AB-'], canReceiveFrom: ['A-', 'B-', 'AB-', 'O-'], population: '1%', color: 'from-purple-400 to-purple-500' },
    { type: 'O+', canDonateTo: ['A+', 'B+', 'AB+', 'O+'], canReceiveFrom: ['O+', 'O-'], population: '37%', color: 'from-emerald-500 to-emerald-600' },
    { type: 'O-', canDonateTo: ['All'], canReceiveFrom: ['O-'], population: '7%', color: 'from-emerald-400 to-emerald-500', special: 'Universal Donor' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.8, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" as const },
    },
  };

  return (
    <section ref={ref} className="py-24 lg:py-32 bg-background relative overflow-hidden">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
        <View className="w-full h-full">
          <BloodCellsScene />
        </View>
      </div>

      {/* Legacy Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-full h-full" style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, hsl(var(--border)) 1px, transparent 0)',
          backgroundSize: '48px 48px'
        }} />
      </div>

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-2xl mx-auto mb-16"
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <motion.span
            className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm uppercase tracking-wider px-4 py-2 rounded-full mb-6"
            whileHover={{ scale: 1.05 }}
          >
            <Droplet className="w-4 h-4 fill-current" />
            Blood Compatibility
          </motion.span>
          <h2 className="text-3xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Understanding{' '}
            <span className="text-primary">Blood Types</span>
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Knowing your blood type and compatibility is crucial for safe transfusions.
            Our matching engine ensures perfect compatibility every time.
          </p>
        </motion.div>

        {/* Blood Types Grid */}
        <motion.div
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          variants={containerVariants}
          initial="hidden"
          animate={isVisible ? "visible" : "hidden"}
        >
          {bloodTypes.map((blood, index) => (
            <motion.div
              key={blood.type}
              variants={itemVariants}
              className="group cursor-pointer"
              onClick={() => setSelectedType(selectedType === blood.type ? null : blood.type)}
            >
              <motion.div
                className={`bg-card rounded-3xl p-6 border transition-all duration-500 h-full relative overflow-hidden ${selectedType === blood.type
                    ? 'border-primary shadow-xl'
                    : 'border-border hover:border-primary/30'
                  }`}
                whileHover={{ y: -8 }}
                layout
              >
                {/* Special Badge Glow */}
                {blood.special && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  />
                )}

                {/* Blood Type Badge */}
                <div className="flex items-start justify-between mb-6 relative z-10">
                  <motion.div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${blood.color} flex items-center justify-center text-white font-bold text-xl shadow-lg`}
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {blood.type}
                  </motion.div>
                  <span className="text-sm font-medium text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
                    {blood.population}
                  </span>
                </div>

                {/* Special Badge */}
                {blood.special && (
                  <motion.div
                    className="flex items-center gap-2 text-primary text-sm font-medium mb-4 bg-primary/10 px-3 py-2 rounded-lg relative z-10"
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                  >
                    <AlertCircle className="w-4 h-4" />
                    {blood.special}
                  </motion.div>
                )}

                {/* Can Donate To */}
                <div className="mb-4 relative z-10">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                    <ArrowRight className="w-3 h-3" />
                    Can Donate To
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(blood.canDonateTo) ? (
                      blood.canDonateTo[0] === 'All' ? (
                        <motion.span
                          className="text-sm font-medium text-success bg-success/10 px-3 py-1.5 rounded-lg flex items-center gap-1"
                          whileHover={{ scale: 1.05 }}
                        >
                          <Check className="w-3 h-3" />
                          All Blood Types
                        </motion.span>
                      ) : (
                        blood.canDonateTo.map((type) => (
                          <motion.span
                            key={type}
                            className="text-xs font-medium bg-muted px-2.5 py-1.5 rounded-lg"
                            whileHover={{ scale: 1.1 }}
                          >
                            {type}
                          </motion.span>
                        ))
                      )
                    ) : null}
                  </div>
                </div>

                {/* Can Receive From */}
                <div className="relative z-10">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                    <ArrowRight className="w-3 h-3 rotate-180" />
                    Can Receive From
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(blood.canReceiveFrom) ? (
                      blood.canReceiveFrom[0] === 'All' ? (
                        <motion.span
                          className="text-sm font-medium text-info bg-info/10 px-3 py-1.5 rounded-lg flex items-center gap-1"
                          whileHover={{ scale: 1.05 }}
                        >
                          <Check className="w-3 h-3" />
                          All Blood Types
                        </motion.span>
                      ) : (
                        blood.canReceiveFrom.map((type) => (
                          <motion.span
                            key={type}
                            className="text-xs font-medium bg-muted px-2.5 py-1.5 rounded-lg"
                            whileHover={{ scale: 1.1 }}
                          >
                            {type}
                          </motion.span>
                        ))
                      )
                    ) : null}
                  </div>
                </div>

                {/* Hover Indicator */}
                <motion.div
                  className="absolute bottom-4 right-4 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  initial={false}
                  animate={selectedType === blood.type ? { rotate: 45 } : { rotate: 0 }}
                >
                  <ArrowRight className="w-4 h-4 text-primary" />
                </motion.div>
              </motion.div>
            </motion.div>
          ))}
        </motion.div>

        {/* Info Box */}
        <motion.div
          className="mt-12 max-w-2xl mx-auto text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.8 }}
        >
          <div className="bg-muted/50 rounded-2xl p-6 border border-border">
            <p className="text-muted-foreground">
              <strong className="text-foreground">Did you know?</strong> O- blood type is the universal donor and can be given to patients of all blood types in emergencies.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
