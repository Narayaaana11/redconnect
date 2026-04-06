// User Roles
export type UserRole = 'donor' | 'receiver' | 'hospital' | 'admin' | 'camp_admin' | 'super_admin';

// Blood Groups
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

// Availability Status
export type AvailabilityStatus = 'available' | 'temporarily_unavailable' | 'emergency_only';

// Request Urgency
export type UrgencyLevel = 'low' | 'normal' | 'medium' | 'high' | 'critical';

// Request Status
export type RequestStatus = 'created' | 'pending' | 'matching' | 'accepted' | 'fulfilled' | 'expired' | 'cancelled';

// Donor Interface
export interface Donor {
  id: string;
  uniqueDonorId: string;
  fullName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  bloodGroup: BloodGroup;
  phone: string; // encrypted
  email: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
  };
  lastDonationDate: Date | null;
  availabilityStatus: AvailabilityStatus;
  consentGiven: boolean;
  consentTimestamp: Date;
  consentIP: string;
  createdAt: Date;
  updatedAt: Date;
}

// Blood Request Interface
export interface BloodRequest {
  id: string;
  receiverId: string;
  patientAge: number;
  patientGender: 'male' | 'female' | 'other';
  bloodGroup: BloodGroup;
  unitsRequired: number;
  urgencyLevel: UrgencyLevel;
  hospitalName: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
  };
  status: RequestStatus;
  matchedDonors: string[];
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
}

// Blood Camp Interface
export interface BloodCamp {
  id: string;
  name: string;
  type: 'hospital' | 'ngo' | 'camp';
  address: string;
  city: string;
  contactEmail: string;
  contactPhone: string;
  isActive: boolean;
  createdAt: Date;
}

// Donation History
export interface DonationRecord {
  id: string;
  donorId: string;
  bloodCampId: string;
  donationDate: Date;
  bloodGroup: BloodGroup;
  unitsCollected: number;
  notes: string;
}

// User Interface
export interface User {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

// Analytics Data
export interface AnalyticsData {
  totalDonors: number;
  activeDonors: number;
  totalRequests: number;
  fulfilledRequests: number;
  pendingRequests: number;
  bloodGroupDistribution: Record<BloodGroup, number>;
  cityWiseStats: Array<{
    city: string;
    donors: number;
    requests: number;
  }>;
}
