import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Mail, Phone, MapPin } from "lucide-react";

export default function Contact() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 lg:px-8 py-12 lg:py-16">
        <div className="max-w-2xl mx-auto card-dashboard">
          <h1 className="text-3xl font-display font-bold text-foreground mb-4">
            Contact Us
          </h1>
          <p className="text-muted-foreground mb-8">
            Reach out for donor support, emergency help, or partnership
            requests.
          </p>

          <div className="space-y-4">
            <div className="flex items-center gap-3 text-foreground">
              <Mail className="w-5 h-5 text-primary" />
              <span>support@redconnect.org</span>
            </div>
            <div className="flex items-center gap-3 text-foreground">
              <Phone className="w-5 h-5 text-primary" />
              <span>+1 (800) RED-HELP</span>
            </div>
            <div className="flex items-center gap-3 text-foreground">
              <MapPin className="w-5 h-5 text-primary" />
              <span>Available Nationwide</span>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
