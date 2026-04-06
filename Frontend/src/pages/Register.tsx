import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { setAuth } from "@/lib/auth";
import {
  Heart,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Calendar,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Unable to create account";

export default function Register() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    age: "",
    gender: "",
    bloodGroup: "",
    city: "",
    consent: false,
  });

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const updateField = (field: string, value: string | boolean) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { token, user } = await authApi.register({
        ...formData,
        role: "donor",
      });
      setAuth(token, user);
      toast({
        title: "Registration complete",
        description: "Welcome to RedConnect!",
      });
      navigate("/dashboard");
    } catch (error: unknown) {
      toast({
        title: "Registration failed",
        description: getErrorMessage(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Image */}
      <div className="hidden lg:block lg:w-1/2 hero-gradient relative">
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="text-center text-white">
            <div className="w-24 h-24 mx-auto mb-8 rounded-3xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
              <Heart className="w-12 h-12 text-white fill-current" />
            </div>
            <h2 className="text-3xl font-display font-bold mb-4">
              Become a Lifesaver
            </h2>
            <p className="text-lg text-white/80 max-w-md">
              Register as a blood donor and help save lives in your community.
              Your contribution matters.
            </p>

            <div className="mt-12 grid grid-cols-3 gap-6 max-w-sm mx-auto">
              <div className="text-center">
                <p className="text-3xl font-bold">3</p>
                <p className="text-sm text-white/70">
                  Lives saved per donation
                </p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">10</p>
                <p className="text-sm text-white/70">Minutes to donate</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">18+</p>
                <p className="text-sm text-white/70">Minimum age</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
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

          {/* Progress Steps */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`flex-1 h-1.5 rounded-full transition-colors ${
                  s <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>

          <h1 className="text-2xl font-display font-bold text-foreground mb-2">
            {step === 1 && "Create your account"}
            {step === 2 && "Personal details"}
            {step === 3 && "Blood information"}
          </h1>
          <p className="text-muted-foreground mb-8">
            {step === 1 && "Enter your credentials to get started."}
            {step === 2 && "Tell us a bit about yourself."}
            {step === 3 && "Help us match you with those in need."}
          </p>

          <form onSubmit={handleSubmit}>
            {/* Step 1: Account Info */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <Label htmlFor="fullName" className="form-label">
                    Full Name
                  </Label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      value={formData.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Enter your full name"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email" className="form-label">
                    Email address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="Enter your email"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password" className="form-label">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => updateField("password", e.target.value)}
                      placeholder="Create a password"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Must be at least 8 characters with a number and special
                    character.
                  </p>
                </div>

                <Button
                  type="button"
                  className="w-full"
                  size="lg"
                  onClick={() => setStep(2)}
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}

            {/* Step 2: Personal Details */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <Label htmlFor="phone" className="form-label">
                    Phone Number
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="Enter your phone number"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Your phone will be encrypted and never shared publicly.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="age" className="form-label">
                      Age
                    </Label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="age"
                        type="number"
                        min="18"
                        max="65"
                        value={formData.age}
                        onChange={(e) => updateField("age", e.target.value)}
                        placeholder="Your age"
                        className="form-input pl-11"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="form-label">Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(v) => updateField("gender", v)}
                    >
                      <SelectTrigger className="form-input">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="city" className="form-label">
                    City
                  </Label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      placeholder="Enter your city"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={() => setStep(3)}
                  >
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Blood Info */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <Label className="form-label">Blood Group</Label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {bloodGroups.map((group) => (
                      <button
                        key={group}
                        type="button"
                        onClick={() => updateField("bloodGroup", group)}
                        className={`py-3 rounded-xl font-semibold transition-all ${
                          formData.bloodGroup === group
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground hover:bg-muted/80"
                        }`}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-muted rounded-xl">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="consent"
                      checked={formData.consent}
                      onCheckedChange={(checked) =>
                        updateField("consent", checked as boolean)
                      }
                    />
                    <label
                      htmlFor="consent"
                      className="text-sm text-muted-foreground leading-relaxed cursor-pointer"
                    >
                      I consent to share my blood donation status with verified
                      hospitals and blood camps. I understand my personal
                      contact details will remain private and only be shared
                      with my explicit permission.{" "}
                      <Link
                        to="/consent"
                        className="text-primary hover:underline"
                      >
                        Read full consent policy
                      </Link>
                    </label>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={!formData.consent}
                  >
                    Complete Registration
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}
          </form>

          <p className="text-center text-muted-foreground mt-6">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-primary font-medium hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
