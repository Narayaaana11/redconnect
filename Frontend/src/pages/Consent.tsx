import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function Consent() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 lg:px-8 py-12 lg:py-16">
        <div className="max-w-3xl mx-auto card-dashboard space-y-4">
          <h1 className="text-3xl font-display font-bold text-foreground">
            Consent Policy
          </h1>
          <p className="text-muted-foreground">
            By using RedConnect, you consent to storing your donor profile for
            verified matching. Personal contact information is protected and
            shared only when required for confirmed donation coordination.
          </p>
          <p className="text-muted-foreground">
            You can revoke consent anytime by updating account settings or
            contacting support.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
