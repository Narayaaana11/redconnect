import { UserPlus, Search, Bell, Heart, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useScrollAnimation } from '@/hooks/useScrollAnimation';

export function HowItWorks() {
  const { ref, isVisible } = useScrollAnimation(0.2);

  const steps = [
    {
      icon: UserPlus,
      title: 'Register as Donor',
      description: 'Create your profile with blood type, location, and availability. All data is encrypted and secure.',
      color: 'from-info to-info/70',
      bgColor: 'bg-info/10',
    },
    {
      icon: Search,
      title: 'Get Matched',
      description: 'Our smart matching engine connects you with patients based on blood compatibility and proximity.',
      color: 'from-warning to-warning/70',
      bgColor: 'bg-warning/10',
    },
    {
      icon: Bell,
      title: 'Receive Alerts',
      description: 'Get notified when someone nearby needs your blood type. Choose to accept or decline with one tap.',
      color: 'from-accent to-accent/70',
      bgColor: 'bg-accent/10',
    },
    {
      icon: Heart,
      title: 'Save Lives',
      description: 'Visit the blood camp or hospital, donate safely, and track your life-saving contribution.',
      color: 'from-primary to-primary/70',
      bgColor: 'bg-primary/10',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" as const },
    },
  };

  return (
    <section ref={ref} className="py-24 lg:py-32 bg-secondary/30 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-50">
        <div className="absolute top-0 left-0 w-full h-full" style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, hsl(var(--border)) 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="container mx-auto px-4 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-2xl mx-auto mb-20"
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <motion.span
            className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm uppercase tracking-wider px-4 py-2 rounded-full mb-6"
            whileHover={{ scale: 1.05 }}
          >
            <CheckCircle className="w-4 h-4" />
            How It Works
          </motion.span>
          <h2 className="text-3xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Saving Lives Made{' '}
            <span className="text-primary relative">
              Simple
              <motion.span
                className="absolute -bottom-2 left-0 w-full h-1 bg-primary/30 rounded-full"
                initial={{ scaleX: 0 }}
                animate={isVisible ? { scaleX: 1 } : {}}
                transition={{ delay: 0.5, duration: 0.8 }}
              />
            </span>
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            From registration to donation, we've streamlined every step to make blood donation 
            as easy and impactful as possible.
          </p>
        </motion.div>

        {/* Steps Grid */}
        <motion.div
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-8"
          variants={containerVariants}
          initial="hidden"
          animate={isVisible ? "visible" : "hidden"}
        >
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              className="relative group"
              variants={itemVariants}
            >
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <motion.div
                  className="hidden lg:block absolute top-16 left-[60%] w-[80%] h-0.5"
                  initial={{ scaleX: 0 }}
                  animate={isVisible ? { scaleX: 1 } : {}}
                  transition={{ delay: 0.5 + index * 0.2, duration: 0.5 }}
                  style={{ originX: 0 }}
                >
                  <div className="w-full h-full bg-gradient-to-r from-border via-primary/30 to-border" />
                </motion.div>
              )}

              <motion.div
                className="relative bg-card rounded-3xl p-8 border border-border hover:border-primary/30 transition-all duration-500 h-full"
                whileHover={{ 
                  y: -8, 
                  boxShadow: "0 20px 40px -15px rgba(0,0,0,0.1)",
                }}
              >
                {/* Step Number */}
                <motion.div
                  className="absolute -top-4 -right-4 w-10 h-10 bg-gradient-to-br from-primary to-accent text-primary-foreground rounded-xl flex items-center justify-center font-bold text-sm shadow-lg"
                  whileHover={{ scale: 1.1, rotate: 10 }}
                >
                  {index + 1}
                </motion.div>

                {/* Icon */}
                <motion.div
                  className={`w-16 h-16 bg-gradient-to-br ${step.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg`}
                  whileHover={{ scale: 1.1, rotate: -5 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  <step.icon className="w-8 h-8 text-white" />
                </motion.div>

                {/* Content */}
                <h3 className="text-xl font-semibold text-foreground mb-3">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{step.description}</p>

                {/* Hover Glow */}
                <div className={`absolute inset-0 ${step.bgColor} rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-xl`} />
              </motion.div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
