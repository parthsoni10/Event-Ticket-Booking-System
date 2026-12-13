import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import type { BookingItem, EventItem, PaginatedResponse, User } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export interface SearchEventsParams {
  q?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  includePast?: boolean;
  page?: number;
  limit?: number;
}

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

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        const requestUrl = error.config?.url || '';
        const isAuthEndpoint =
          requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

        if (error.response?.status === 401 && !isAuthEndpoint) {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          if (
            !window.location.pathname.startsWith('/login') &&
            !window.location.pathname.startsWith('/register')
          ) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(data: { name: string; email: string; password: string }): Promise<{ user: User; token: string }> {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async login(data: { email: string; password: string }): Promise<{ user: User; token: string }> {
    const response = await this.client.post('/auth/login', data);
    return response.data;
  }

  // Event endpoints
  async getEvents(params?: { page?: number; limit?: number; includePast?: boolean }): Promise<PaginatedResponse<EventItem>> {
    const response = await this.client.get('/events', { params });
    return response.data;
  }

  async searchEvents(params: SearchEventsParams): Promise<PaginatedResponse<EventItem>> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const response = await this.client.get('/events/search', { params: cleanParams });
    return response.data;
  }

  async getEvent(id: string): Promise<EventItem> {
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
  }): Promise<EventItem> {
    const response = await this.client.post('/events', data);
    return response.data;
  }

  async updateEvent(
    id: string,
    data: Partial<{
      code: string;
      name: string;
      venue: string;
      category: string;
      startsAt: string;
      price: number;
    }>
  ): Promise<EventItem> {
    const response = await this.client.put(`/events/${id}`, data);
    return response.data;
  }

  async deleteEvent(id: string): Promise<void> {
    await this.client.delete(`/events/${id}`);
  }

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const response = await this.client.post(`/events/${id}/add-seats`, { seats });
    return response.data;
  }

  async bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
    const response = await this.client.post(`/events/${eventId}/book`, { tickets });
    return response.data;
  }

  // Booking endpoints
  async getMyBookings(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<BookingItem>> {
    const response = await this.client.get('/bookings/me', { params });
    return response.data;
  }

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const response = await this.client.post(`/bookings/${bookingId}/cancel`);
    return response.data;
  }
}

export const api = new ApiClient();
export default api;
