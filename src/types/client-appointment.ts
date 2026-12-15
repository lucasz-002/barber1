import type {
  AppointmentStatus,
} from '@/types/appointment';

export interface ClientAppointment {
  id: string;
  professional_id: string;
  professional_name: string;
  service_id: string;
  service_name: string;
  service_price: number;
  duration_minutes: number;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  client_notes: string | null;
  cancellation_reason: string | null;
  total_count: number;
}

export interface ClientAppointmentsParams {
  history?: boolean;
  limit?: number;
  offset?: number;
}