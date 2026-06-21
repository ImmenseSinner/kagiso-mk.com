/** Shared TypeScript interfaces for the frontend. */

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  isVerified?: boolean;
}

export interface Service {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  unit: string;
  isCourse: boolean;
  active: boolean;
  displayOrder: number;
}

export interface OrderItem {
  serviceId: number;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isCourse: boolean;
}

export type OrderStatus =
  | 'pending' | 'paid' | 'processing' | 'completed' | 'cancelled' | 'refunded';

export interface Order {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  total: number;
  currency: string;
  customerName?: string;
  customerEmail?: string;
  paypalVerified?: boolean;
  proofEmailed?: boolean;
  certificateNumber?: string | null;
  certificateCode?: string | null;
  paidAt?: string | null;
  createdAt: string;
  tracking?: { status: OrderStatus; note?: string; createdAt: string }[];
}

export interface Appointment {
  id: number;
  bookingCode: string;
  fullName: string;
  email: string;
  phone: string;
  serviceName?: string;
  preferredDate: string;
  preferredTime: string;
  location: string;
  status: string;
  notes?: string;
  createdAt: string;
}

export interface ChatMsg {
  id?: number;
  sender: 'customer' | 'ai' | 'agent';
  message: string;
  createdAt?: string;
}

export interface CertificateInfo {
  valid: boolean;
  message?: string;
  certificate?: {
    certificateNumber: string;
    studentName: string;
    courseName: string;
    issuedAt: string;
    status: string;
  };
}
