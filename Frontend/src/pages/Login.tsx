import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { setAuth } from "@/lib/auth";
import { Heart, Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Unable to sign in";

export default function Login() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { token, user } = await authApi.login({ email, password });
      setAuth(token, user);
      const userName = user?.fullName || user?.name || "there";
      toast({
        title: "Successfully signed in",
        description: `Welcome back, ${userName}`,
      });
      navigate("/dashboard");
    } catch (error: unknown) {
      toast({
        title: "Login failed",
        description: getErrorMessage(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="w-5 h-5 text-primary-foreground fill-current" />
            </div>
            <span className="text-xl font-display font-bold text-foreground">
              Red<span className="text-primary">Connect</span>
            </span>
          </Link>

          <h1 className="text-2xl font-display font-bold text-foreground mb-2">
            Welcome back
          </h1>
          <p className="text-muted-foreground mb-8">
            Sign in to your account to continue saving lives.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="email" className="form-label">
                Email address
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="form-input pl-11"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="password" className="form-label mb-0">
                  Password
                </Label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="form-input pl-11 pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg">
              Sign In
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </form>

          <p className="text-center text-muted-foreground mt-6">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="text-primary font-medium hover:underline"
            >
              Register now
            </Link>
          </p>

          {/* Demo Accounts */}
          <div className="mt-8 p-4 bg-muted rounded-xl">
            <p className="text-sm font-medium text-foreground mb-3">
              Demo Accounts:
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Donor: donor@demo.com</p>
              <p>Receiver: receiver@demo.com</p>
              <p>Camp Admin: admin@demo.com</p>
              <p>Super Admin: super@demo.com</p>
              <p className="text-xs mt-2">Password: demo123</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Image */}
      <div className="hidden lg:block lg:w-1/2 hero-gradient relative">
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="text-center text-white">
            <div className="w-24 h-24 mx-auto mb-8 rounded-3xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
              <Heart className="w-12 h-12 text-white fill-current" />
            </div>
            <h2 className="text-3xl font-display font-bold mb-4">
              Every Drop Counts
            </h2>
            <p className="text-lg text-white/80 max-w-md">
              Join our community of lifesavers. Your blood donation can save up
              to 3 lives.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
