import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Heart,
  User,
  Calendar,
  MapPin,
  Building2,
  AlertTriangle,
  Phone,
  ArrowRight,
  Shield,
  Clock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";
import { getAuthToken } from "@/lib/auth";

const getErrorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Unable to submit request right now.";

type GeoPosition = {
  latitude: number;
  longitude: number;
};

type ReverseGeocodeResponse = {
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state_district?: string;
    county?: string;
    state?: string;
  };
};

const getCurrentPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    window.navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 60000,
    });
  });

const reverseGeocode = async (
  latitude: number,
  longitude: number,
): Promise<ReverseGeocodeResponse> => {
  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude,
    )}&lon=${encodeURIComponent(longitude)}&zoom=18&addressdetails=1`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Could not fetch address from GPS location.");
  }

  return (await response.json()) as ReverseGeocodeResponse;
};

const getCityFromGeocode = (payload: ReverseGeocodeResponse) =>
  payload.address?.city ||
  payload.address?.town ||
  payload.address?.village ||
  payload.address?.municipality ||
  payload.address?.state_district ||
  payload.address?.county ||
  payload.address?.state ||
  "";

const getGeolocationErrorMessage = (error: unknown) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "number"
  ) {
    const code = (error as { code: number }).code;
    if (code === 1) return "Location permission was denied.";
    if (code === 2) return "Location information is unavailable.";
    if (code === 3) return "Location request timed out. Please try again.";
  }

  return "Could not access your GPS location.";
};

export default function RequestBlood() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationHint, setLocationHint] = useState("");
  const [gpsPosition, setGpsPosition] = useState<GeoPosition | null>(null);
  const [formData, setFormData] = useState({
    patientName: "",
    patientAge: "",
    patientGender: "",
    bloodGroup: "",
    unitsRequired: "",
    urgency: "",
    hospitalName: "",
    hospitalAddress: "",
    city: "",
    contactName: "",
    contactPhone: "",
    additionalNotes: "",
  });

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const autofillAddressFromGps = useCallback(
    async (showToastOnError: boolean) => {
      if (!window.navigator.geolocation) {
        const message = "This browser does not support GPS location.";
        setLocationHint(message);
        if (showToastOnError) {
          toast({
            title: "GPS not supported",
            description: message,
          });
        }
        return;
      }

      setIsLocating(true);
      setLocationHint("Detecting your current GPS location...");

      try {
        const position = await getCurrentPosition();
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setGpsPosition({ latitude, longitude });

        try {
          const geocode = await reverseGeocode(latitude, longitude);
          const fullAddress =
            geocode.display_name?.trim() ||
            `Latitude ${latitude.toFixed(6)}, Longitude ${longitude.toFixed(6)}`;
          const city = getCityFromGeocode(geocode);

          setFormData((prev) => ({
            ...prev,
            hospitalAddress: fullAddress,
            city: city || prev.city,
          }));

          setLocationHint("Hospital address and city auto-filled from GPS.");
        } catch {
          const fallbackAddress = `Latitude ${latitude.toFixed(6)}, Longitude ${longitude.toFixed(6)}`;
          setFormData((prev) => ({
            ...prev,
            hospitalAddress: fallbackAddress,
          }));
          setLocationHint(
            "GPS coordinates captured. Full address lookup failed, so coordinates were filled.",
          );
        }
      } catch (error: unknown) {
        const message = getGeolocationErrorMessage(error);
        setLocationHint(message);
        if (showToastOnError) {
          toast({
            title: "Location unavailable",
            description: message,
          });
        }
      } finally {
        setIsLocating(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    void autofillAddressFromGps(false);
  }, [autofillAddressFromGps]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!getAuthToken()) {
      toast({
        title: "Sign in required",
        description: "Please sign in before submitting a blood request.",
      });
      navigate("/login");
      return;
    }

    if (
      !formData.patientAge ||
      !formData.patientGender ||
      !formData.bloodGroup ||
      !formData.unitsRequired ||
      !formData.urgency ||
      !formData.hospitalName ||
      !formData.hospitalAddress ||
      !formData.city ||
      !formData.contactName ||
      !formData.contactPhone
    ) {
      toast({
        title: "Missing details",
        description: "Please complete all required fields before submitting.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await api.post("/api/requests", {
        patientName: formData.patientName,
        patientAge: Number(formData.patientAge),
        patientGender: formData.patientGender,
        bloodGroup: formData.bloodGroup,
        unitsRequired: Number(formData.unitsRequired),
        urgency: formData.urgency,
        hospitalName: formData.hospitalName,
        hospitalAddress: formData.hospitalAddress,
        city: formData.city,
        contactName: formData.contactName,
        contactPhone: formData.contactPhone,
        additionalNotes: formData.additionalNotes,
        location: gpsPosition
          ? {
              type: "Point",
              coordinates: [gpsPosition.longitude, gpsPosition.latitude],
            }
          : undefined,
      });
      toast({
        title: "Request has been submitted",
        description:
          "Your blood request has been created and will be matched with donors.",
      });
      navigate("/", { replace: true });
    } catch (error: unknown) {
      toast({
        title: "Submission failed",
        description: getErrorMessage(error),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-12 lg:py-16">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-6">
              <Heart className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl lg:text-4xl font-display font-bold text-foreground mb-4">
              Request Blood
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Submit a blood request and we'll match you with eligible donors
              nearby. All information is kept secure and confidential.
            </p>
          </div>

          {/* Trust Indicators */}
          <div className="grid sm:grid-cols-3 gap-4 mb-10">
            <div className="flex items-center gap-3 p-4 bg-card rounded-xl border border-border">
              <Shield className="w-5 h-5 text-success" />
              <span className="text-sm text-muted-foreground">
                100% Secure & Private
              </span>
            </div>
            <div className="flex items-center gap-3 p-4 bg-card rounded-xl border border-border">
              <Clock className="w-5 h-5 text-info" />
              <span className="text-sm text-muted-foreground">
                Avg. 2.4 hour response
              </span>
            </div>
            <div className="flex items-center gap-3 p-4 bg-card rounded-xl border border-border">
              <AlertTriangle className="w-5 h-5 text-warning" />
              <span className="text-sm text-muted-foreground">
                Priority for critical
              </span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Patient Information */}
            <div className="card-dashboard">
              <h2 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Patient Information
              </h2>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="sm:col-span-2">
                  <Label className="form-label">Patient Name (Optional)</Label>
                  <Input
                    value={formData.patientName}
                    onChange={(e) => updateField("patientName", e.target.value)}
                    placeholder="Enter patient name"
                    className="form-input"
                  />
                </div>

                <div>
                  <Label className="form-label">Patient Age *</Label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="number"
                      min="0"
                      max="120"
                      value={formData.patientAge}
                      onChange={(e) =>
                        updateField("patientAge", e.target.value)
                      }
                      placeholder="Age"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label className="form-label">Patient Gender *</Label>
                  <Select
                    value={formData.patientGender}
                    onValueChange={(v) => updateField("patientGender", v)}
                  >
                    <SelectTrigger className="form-input">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Blood Requirements */}
            <div className="card-dashboard">
              <h2 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary" />
                Blood Requirements
              </h2>

              <div className="space-y-6">
                <div>
                  <Label className="form-label">Blood Group Required *</Label>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mt-2">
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

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <Label className="form-label">Units Required *</Label>
                    <Select
                      value={formData.unitsRequired}
                      onValueChange={(v) => updateField("unitsRequired", v)}
                    >
                      <SelectTrigger className="form-input">
                        <SelectValue placeholder="Select units" />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                          <SelectItem key={num} value={num.toString()}>
                            {num} {num === 1 ? "unit" : "units"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="form-label">Urgency Level *</Label>
                    <Select
                      value={formData.urgency}
                      onValueChange={(v) => updateField("urgency", v)}
                    >
                      <SelectTrigger className="form-input">
                        <SelectValue placeholder="Select urgency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-info" />
                            Normal (Within a week)
                          </div>
                        </SelectItem>
                        <SelectItem value="high">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-warning" />
                            High Priority (Within 48 hours)
                          </div>
                        </SelectItem>
                        <SelectItem value="critical">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-critical animate-pulse" />
                            Critical (Within 24 hours)
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            {/* Hospital Information */}
            <div className="card-dashboard">
              <h2 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                Hospital Information
              </h2>

              <div className="space-y-6">
                <div>
                  <Label className="form-label">Hospital Name *</Label>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      value={formData.hospitalName}
                      onChange={(e) =>
                        updateField("hospitalName", e.target.value)
                      }
                      placeholder="Enter hospital name"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Label className="form-label">Hospital Address *</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void autofillAddressFromGps(true)}
                      disabled={isLocating}
                    >
                      <MapPin className="w-4 h-4 mr-2" />
                      {isLocating ? "Detecting..." : "Use Current GPS"}
                    </Button>
                  </div>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-3 w-4 h-4 text-muted-foreground" />
                    <Textarea
                      value={formData.hospitalAddress}
                      onChange={(e) =>
                        updateField("hospitalAddress", e.target.value)
                      }
                      placeholder="Enter full address"
                      className="form-input pl-11 min-h-[80px]"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {locationHint ||
                      "Allow GPS access to auto-fill full hospital address and city."}
                  </p>
                  {gpsPosition && (
                    <p className="text-xs text-muted-foreground mt-1">
                      GPS: {gpsPosition.latitude.toFixed(6)}, {gpsPosition.longitude.toFixed(6)}
                    </p>
                  )}
                </div>

                <div>
                  <Label className="form-label">City *</Label>
                  <Input
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Enter city"
                    className="form-input"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="card-dashboard">
              <h2 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                <Phone className="w-5 h-5 text-primary" />
                Contact Information
              </h2>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <Label className="form-label">Contact Person Name *</Label>
                  <Input
                    value={formData.contactName}
                    onChange={(e) => updateField("contactName", e.target.value)}
                    placeholder="Enter contact name"
                    className="form-input"
                    required
                  />
                </div>

                <div>
                  <Label className="form-label">Contact Phone *</Label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      type="tel"
                      value={formData.contactPhone}
                      onChange={(e) =>
                        updateField("contactPhone", e.target.value)
                      }
                      placeholder="Enter phone number"
                      className="form-input pl-11"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Label className="form-label">
                  Additional Notes (Optional)
                </Label>
                <Textarea
                  value={formData.additionalNotes}
                  onChange={(e) =>
                    updateField("additionalNotes", e.target.value)
                  }
                  placeholder="Any additional information that might help..."
                  className="form-input min-h-[100px]"
                />
              </div>
            </div>

            {/* Submit */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                type="submit"
                size="lg"
                className="flex-1"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Submit Blood Request"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button type="button" variant="outline" size="lg" asChild>
                <Link to="/">Cancel</Link>
              </Button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
