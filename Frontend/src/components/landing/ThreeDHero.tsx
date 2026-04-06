
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { Scene } from "./Scene";
import { Button } from "@/components/ui/button";
import { ArrowRight, Heart } from "lucide-react";
import { Link } from "react-router-dom";

export const ThreeDHero = () => {
    return (
        <section className="relative w-full h-[90vh] overflow-hidden bg-background flex items-center justify-center">
            {/* 3D Background */}
            <div className="absolute inset-0 z-0">
                <Canvas gl={{ antialias: true, alpha: true }} dpr={[1, 2]}>
                    <Suspense fallback={null}>
                        <Scene />
                    </Suspense>
                </Canvas>
            </div>

            {/* Content Overlay */}
            <div className="container relative z-10 px-4 mx-auto text-center pointer-events-none">
                <div className="max-w-5xl mx-auto space-y-10 pointer-events-auto">
                    <div className="inline-flex items-center px-4 py-2 space-x-2 text-sm font-medium text-red-600 rounded-full bg-red-50/90 backdrop-blur-sm border border-red-100 animate-fade-in-up">
                        <span className="relative flex w-2.5 h-2.5">
                            <span className="absolute inline-flex w-full h-full rounded-full opacity-75 animate-ping bg-red-500"></span>
                            <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-red-600"></span>
                        </span>
                        <span className="tracking-wide uppercase text-xs font-bold">Urgent: Blood Needed Today</span>
                    </div>

                    <h1 className="text-6xl font-extrabold tracking-tight text-foreground sm:text-7xl lg:text-8xl animate-fade-in-up">
                        <span className="block mb-2">Connect for Life</span>
                        <span className="block text-4xl font-semibold text-muted-foreground sm:text-5xl font-sans">
                            Every drop tells a story
                        </span>
                    </h1>

                    <p className="max-w-2xl mx-auto text-xl md:text-2xl text-muted-foreground font-light leading-relaxed animate-fade-in-up">
                        The most advanced network connecting donors with those in need.
                        Simple, fast, and life-saving.
                    </p>

                    <div className="flex flex-col items-center justify-center gap-6 sm:flex-row animate-fade-in-up pt-4">
                        <Link to="/register">
                            <Button size="lg" className="h-16 px-10 text-xl font-bold rounded-full shadow-2xl bg-primary hover:bg-primary/90 text-white hover:scale-105 transition-all duration-300">
                                Become a Donor
                                <Heart className="w-6 h-6 ml-3 fill-current animate-pulse" />
                            </Button>
                        </Link>
                        <Link to="/request-blood">
                            <Button size="lg" variant="outline" className="h-16 px-10 text-xl font-bold rounded-full border-2 bg-background/50 hover:bg-background/80 backdrop-blur-md transition-all duration-300">
                                Request Blood
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Fade to content */}
            <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-background to-transparent z-0 pointer-events-none" />
        </section>
    );
};
