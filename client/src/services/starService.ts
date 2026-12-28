import type { Star, Stroke } from '../types';
import { apiRequest } from './api';

interface StarsResponse {
  stars: Star[];
}

interface StarResponse {
  star: Star | null;
}

export interface CreateStarPayload {
  drawing: Stroke[];
  color: string;
  wish: string;
}

export const starService = {
  listAll() {
    return apiRequest<StarsResponse>('/api/stars');
  },

  getMine() {
    return apiRequest<StarResponse>('/api/stars/me');
  },

  create(payload: CreateStarPayload) {
    return apiRequest<{ star: Star }>('/api/stars', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
