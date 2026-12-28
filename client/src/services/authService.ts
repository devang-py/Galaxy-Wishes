import type { User } from '../types';
import { apiRequest } from './api';

interface AuthResponse {
  user: User;
}

export const authService = {
  signup(email: string, password: string) {
    return apiRequest<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string) {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  logout() {
    return apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
  },

  me() {
    return apiRequest<AuthResponse>('/api/auth/me');
  },
};
