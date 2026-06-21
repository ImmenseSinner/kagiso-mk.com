import api from '../utils/axios';
import type { Service } from '../types';

export const servicesApi = {
  list: () => api.get<{ services: Service[]; grouped: Record<string, Service[]> }>('/services'),
  categories: () => api.get<{ categories: string[] }>('/services/categories'),
  get: (idOrSlug: string) => api.get<{ service: Service }>(`/services/${idOrSlug}`),
};