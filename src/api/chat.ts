import api from '../utils/axios';
import type { ChatMsg } from '../types';

export const chatApi = {
  send: (data: { message: string; sessionId?: string; name?: string; email?: string; phone?: string }) =>
    api.post<{ reply: string; escalate: boolean; sessionId: string }>('/chat/message', data),

  history: (sessionId: string) => api.get<{ messages: ChatMsg[] }>(`/chat/history/${sessionId}`),

  handoff: (data: { name: string; email: string; phone?: string; message?: string; sessionId?: string }) =>
    api.post<{ success: boolean; ticketNumber: string; sessionId: string; whatsapp: string; phone: string; email: string }>('/chat/handoff', data),
};
