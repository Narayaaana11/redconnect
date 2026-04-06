import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { About as AboutSection } from '@/components/landing/About';

const About = () => {
    return (
        <div className="min-h-screen bg-background">
            <Header />
            <main>
                <AboutSection />
            </main>
            <Footer />
        </div>
    );
};

export default About;
