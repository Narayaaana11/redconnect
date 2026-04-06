import { getAuthToken } from './auth';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

const buildUrl = (path: string) => `${API_BASE.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

type ApiError = Error & {
  status: number;
  data: unknown;
};

export interface AuthApiUser {
  _id?: string;
  id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

export interface AuthApiResponse {
  token: string;
  user: AuthApiUser;
}

export interface CurrentUserResponse {
  user: AuthApiUser;
}

export interface PasswordChangeResponse {
  message: string;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
}

export interface ApiUser {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  bloodGroup?: string;
  city?: string;
  availabilityStatus?: string;
  createdAt?: string;
  unavailableUntil?: string;
  unavailableReason?: string;
  maxDistanceKm?: number;
  notificationPreferences?: {
    emailNotifications?: boolean;
    smsNotifications?: boolean;
    urgentAlerts?: boolean;
    weeklyDigest?: boolean;
  };
  [key: string]: unknown;
}

export interface ApiRequest {
  _id: string;
  bloodGroup?: string;
  unitsRequired?: number;
  urgencyLevel?: string;
  status?: string;
  hospital?: string;
  city?: string;
  createdAt?: string;
  requestedBy?: {
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
  };
  [key: string]: unknown;
}

export interface ApiDonation {
  _id: string;
  donationDate?: string;
  status?: string;
  createdAt?: string;
  donorId?: {
    _id?: string;
    name?: string;
    email?: string;
    bloodGroup?: string;
  } | string;
  requestId?: {
    _id?: string;
    bloodGroup?: string;
    hospital?: string;
  } | string;
  [key: string]: unknown;
}

export interface ApiDonorDetails extends ApiUser {
  donations?: ApiDonation[];
}

export interface AdminUsersResponse {
  meta: PaginatedMeta;
  users: ApiUser[];
}

export interface AdminRequestsResponse {
  meta: PaginatedMeta;
  requests: ApiRequest[];
}

export interface AdminDonationsResponse {
  meta: PaginatedMeta;
  donations: ApiDonation[];
}

export interface DonorReminderResponse {
  message: string;
  matchedDonors: number;
  processedDonors: number;
  skippedCooldown: number;
  skippedNoEmail: number;
  emailSent: number;
  emailFailed: number;
  emailSkipped: number;
  notificationsCreated: number;
}

export interface ApiSecurityLog {
  _id: string;
  type: string;
  severity: 'info' | 'warning' | 'critical' | string;
  action: string;
  userId?: string;
  userName?: string;
  email?: string;
  ip?: string;
  location?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface SecurityLogsResponse {
  meta: PaginatedMeta;
  logs: ApiSecurityLog[];
}

export interface DonorListResponse {
  meta: PaginatedMeta;
  donors: ApiUser[];
}

export interface RequestListResponse {
  meta: PaginatedMeta;
  requests: ApiRequest[];
}

export interface PublicUrgentRequestsResponse {
  meta: {
    totalActive: number;
    limit: number;
  };
  requests: ApiRequest[];
}

export interface DonationListResponse {
  meta: PaginatedMeta;
  donations: ApiDonation[];
}

export interface ApiNotification {
  _id: string;
  type: 'new_request' | 'donation_update' | 'system' | string;
  title: string;
  message: string;
  read: boolean;
  readAt?: string;
  eventId?: string;
  createdAt?: string;
  data?: Record<string, unknown>;
}

export interface NotificationListResponse {
  meta: PaginatedMeta & {
    unreadCount: number;
  };
  notifications: ApiNotification[];
}

export interface NotificationReadResponse {
  notification: ApiNotification;
}

export interface NotificationReadAllResponse {
  message: string;
  updated: number;
}

const createApiError = (message: string, status: number, data: unknown): ApiError => {
  const error = new Error(message) as ApiError;
  error.status = status;
  error.data = data;
  return error;
};

const withAuthHeaders = (headers: Record<string, string> = {}) => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}`, ...headers } : headers;
};

const handleResponse = async <T>(res: Response): Promise<T> => {
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const dataMessage =
      typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
        ? data.message
        : null;
    const message = dataMessage || res.statusText || 'Request failed';
    throw createApiError(message, res.status, data);
  }
  return data as T;
};

export const api = {
  post: async <T = unknown>(path: string, body: unknown, headers: Record<string, string> = {}) => {
    const res = await fetch(buildUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...withAuthHeaders(headers) },
      body: JSON.stringify(body),
    });

    return handleResponse<T>(res);
  },
  get: async <T = unknown>(path: string, headers: Record<string, string> = {}) => {
    const res = await fetch(buildUrl(path), { headers: withAuthHeaders(headers) });
    return handleResponse<T>(res);
  },
  patch: async <T = unknown>(path: string, body: unknown, headers: Record<string, string> = {}) => {
    const res = await fetch(buildUrl(path), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...withAuthHeaders(headers) },
      body: JSON.stringify(body),
    });
    return handleResponse<T>(res);
  },
};

export const authApi = {
  login: (payload: { email: string; password: string }) => api.post<AuthApiResponse>('/api/auth/login', payload),
  register: (payload: Record<string, unknown>) => api.post<AuthApiResponse>('/api/auth/register', payload),
  me: (headers: Record<string, string> = {}) => api.get<CurrentUserResponse>('/api/auth/me', headers),
  updateMe: (payload: Record<string, unknown>, headers: Record<string, string> = {}) =>
    api.patch<CurrentUserResponse>('/api/auth/me', payload, headers),
  changePassword: (
    payload: { currentPassword: string; newPassword: string },
    headers: Record<string, string> = {},
  ) => api.patch<PasswordChangeResponse>('/api/auth/password', payload, headers),
};

export const adminApi = {
  getAnalyticsOverview: (months = 6, headers: Record<string, string> = {}) =>
    api.get(`/api/admin/analytics/overview?months=${months}`, headers),
  listUsers: (page = 1, limit = 100, headers: Record<string, string> = {}) =>
    api.get<AdminUsersResponse>(`/api/admin/users?page=${page}&limit=${limit}`, headers),
  listRequests: (page = 1, limit = 100, headers: Record<string, string> = {}) =>
    api.get<AdminRequestsResponse>(`/api/admin/requests?page=${page}&limit=${limit}`, headers),
  listDonations: (page = 1, limit = 100, headers: Record<string, string> = {}) =>
    api.get<AdminDonationsResponse>(`/api/admin/donations?page=${page}&limit=${limit}`, headers),
  listSecurityLogs: (
    params: {
      page?: number;
      limit?: number;
      search?: string;
      severity?: string;
      type?: string;
    } = {},
    headers: Record<string, string> = {},
  ) => {
    const search = new URLSearchParams();
    search.set('page', String(params.page || 1));
    search.set('limit', String(params.limit || 50));
    if (params.search) search.set('search', params.search);
    if (params.severity) search.set('severity', params.severity);
    if (params.type) search.set('type', params.type);
    return api.get<SecurityLogsResponse>(`/api/admin/security/logs?${search.toString()}`, headers);
  },
  sendDonorReminders: (
    payload: {
      donorIds?: string[];
      bloodGroup?: string;
      availabilityStatus?: string;
      search?: string;
      onlyEligible?: boolean;
      subject?: string;
      message?: string;
    },
    headers: Record<string, string> = {},
  ) => api.post<DonorReminderResponse>('/api/admin/donors/reminders', payload, headers),
};

export const dashboardApi = {
  getOverview: (headers: Record<string, string> = {}) => api.get('/api/dashboard', headers),
};

export const donorApi = {
  list: (
    params: { bloodGroup?: string; availabilityStatus?: string; city?: string; page?: number; limit?: number } = {},
    headers: Record<string, string> = {},
  ) => {
    const search = new URLSearchParams();
    if (params.bloodGroup) search.set('bloodGroup', params.bloodGroup);
    if (params.availabilityStatus) search.set('availabilityStatus', params.availabilityStatus);
    if (params.city) search.set('city', params.city);
    search.set('page', String(params.page || 1));
    search.set('limit', String(params.limit || 100));
    return api.get<DonorListResponse>(`/api/donors?${search.toString()}`, headers);
  },
  listDonations: (
    params: { page?: number; limit?: number } = {},
    headers: Record<string, string> = {},
  ) => {
    const search = new URLSearchParams();
    search.set('page', String(params.page || 1));
    search.set('limit', String(params.limit || 100));
    return api.get<DonationListResponse>(`/api/donors/donations?${search.toString()}`, headers);
  },
  createDonation: (
    payload: { requestId: string; donorId?: string; donationDate?: string },
    headers: Record<string, string> = {},
  ) => api.post<ApiDonation>('/api/donors/donations', payload, headers),
  getById: (id: string, headers: Record<string, string> = {}) => api.get<ApiDonorDetails>(`/api/donors/${id}`, headers),
};

export const requestApi = {
  list: (
    params: { status?: string; urgencyLevel?: string; page?: number; limit?: number } = {},
    headers: Record<string, string> = {},
  ) => {
    const search = new URLSearchParams();
    if (params.status) search.set('status', params.status);
    if (params.urgencyLevel) search.set('urgencyLevel', params.urgencyLevel);
    search.set('page', String(params.page || 1));
    search.set('limit', String(params.limit || 100));
    return api.get<RequestListResponse>(`/api/requests?${search.toString()}`, headers);
  },
  listPublicUrgent: (limit = 3, headers: Record<string, string> = {}) =>
    api.get<PublicUrgentRequestsResponse>(`/api/requests/public/urgent?limit=${limit}`, headers),
  getById: (id: string, headers: Record<string, string> = {}) => api.get(`/api/requests/${id}`, headers),
  create: (payload: Record<string, unknown>, headers: Record<string, string> = {}) =>
    api.post('/api/requests', payload, headers),
  updateStatus: (id: string, status: 'pending' | 'matching' | 'fulfilled' | 'cancelled', headers: Record<string, string> = {}) =>
    api.patch(`/api/requests/${id}/status`, { status }, headers),
};

export const notificationApi = {
  list: (
    params: { page?: number; limit?: number; unreadOnly?: boolean } = {},
    headers: Record<string, string> = {},
  ) => {
    const search = new URLSearchParams();
    search.set('page', String(params.page || 1));
    search.set('limit', String(params.limit || 50));
    if (params.unreadOnly) {
      search.set('unreadOnly', 'true');
    }
    return api.get<NotificationListResponse>(`/api/notifications?${search.toString()}`, headers);
  },
  markRead: (id: string, headers: Record<string, string> = {}) =>
    api.patch<NotificationReadResponse>(`/api/notifications/${id}/read`, {}, headers),
  markAllRead: (headers: Record<string, string> = {}) =>
    api.patch<NotificationReadAllResponse>('/api/notifications/read-all', {}, headers),
};

export default api;
