import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";

export default function ForgotPassword() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 lg:px-8 py-12 lg:py-16">
        <div className="max-w-xl mx-auto card-dashboard space-y-4">
          <h1 className="text-3xl font-display font-bold text-foreground">
            Reset Password
          </h1>
          <p className="text-muted-foreground">
            Password reset flow is being finalized. Please contact support for
            immediate assistance.
          </p>
          <div className="flex gap-3">
            <Button asChild>
              <Link to="/contact">Contact Support</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/login">Back to Login</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
