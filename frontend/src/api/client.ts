import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor - add auth token
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('auth_token');
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor - handle errors
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Clear auth and redirect to login
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(data: { name: string; email: string; password: string }) {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async login(data: { email: string; password: string }) {
    const response = await this.client.post('/auth/login', data);
    return response.data;
  }

  // Event endpoints
  async getEvents(params?: { page?: number; limit?: number }) {
    const response = await this.client.get('/events', { params });
    return response.data;
  }

  async searchEvents(params: {
    q?: string;
    venue?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    limit?: number;
  }) {
    const response = await this.client.get('/events/search', { params });
    return response.data;
  }

  async getEvent(id: string) {
    const response = await this.client.get(`/events/${id}`);
    return response.data;
  }

  async createEvent(data: {
    code: string;
    name: string;
    venue: string;
    category: string;
    startsAt: string;
    price: number;
    totalSeats: number;
  }) {
    const response = await this.client.post('/events', data);
    return response.data;
  }

  async updateEvent(id: string, data: Partial<{
    code: string;
    name: string;
    venue: string;
    category: string;
    startsAt: string;
    price: number;
  }>) {
    const response = await this.client.put(`/events/${id}`, data);
    return response.data;
  }

  async deleteEvent(id: string) {
    const response = await this.client.delete(`/events/${id}`);
    return response.data;
  }

  async addSeats(id: string, seats: number) {
    const response = await this.client.post(`/events/${id}/add-seats`, { seats });
    return response.data;
  }

  async bookTickets(eventId: string, tickets: number) {
    const response = await this.client.post(`/events/${eventId}/book`, { tickets });
    return response.data;
  }

  // Booking endpoints
  async getMyBookings(params?: { page?: number; limit?: number }) {
    const response = await this.client.get('/bookings/me', { params });
    return response.data;
  }

  async cancelBooking(bookingId: string) {
    const response = await this.client.post(`/bookings/${bookingId}/cancel`);
    return response.data;
  }
}

export const api = new ApiClient();
export default api;