import api from '../utils/axios';
import type { Order, CertificateInfo } from '../types';

export const ordersApi = {
  create: (data: { items: { serviceId: number; quantity: number }[]; customerName: string; customerEmail: string; customerPhone?: string }) =>
    api.post<{ order: Order }>('/orders', data),

  list: () => api.get<{ orders: Order[] }>('/orders'),

  get: (orderNumber: string) => api.get<{ order: Order }>(`/orders/${orderNumber}`),

  verifyCertificate: (code: string) =>
    api.get<CertificateInfo>(`/orders/certificate/verify/${code}`),

  downloadCertificateUrl: (code: string) =>
    `${api.defaults.baseURL}/orders/certificate/${code}/download`,
};