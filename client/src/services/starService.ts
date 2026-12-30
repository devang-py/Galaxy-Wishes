import type { Star, Stroke } from '../types';
import { apiRequest } from './api';

interface StarsResponse {
  stars: Star[];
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

  listMine() {
    return apiRequest<StarsResponse>('/api/stars/mine');
  },

  getForEdit(id: string) {
    return apiRequest<{ star: Star }>(`/api/stars/${encodeURIComponent(id)}/edit`);
  },

  create(payload: CreateStarPayload) {
    return apiRequest<{ star: Star }>('/api/stars', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: CreateStarPayload) {
    return apiRequest<{ star: Star }>(`/api/stars/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteById(id: string) {
    return apiRequest<void>(`/api/stars/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
