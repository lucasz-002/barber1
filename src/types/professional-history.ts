import type {
  AppointmentStatus,
} from '@/types/appointment';

export type ProfessionalHistoryStatus =
  Extract<
    AppointmentStatus,
    'completed' | 'cancelled' | 'no_show'
  >;

export interface ProfessionalHistoryItem {

  id: string;

  customer_id: string;

  client_id: string | null;

  client_name: string;

  client_phone: string | null;

  service_id: string;

  service_name: string;

  service_price: number;

  duration_minutes: number;

  starts_at: string;

  ends_at: string;

  status: ProfessionalHistoryStatus;

  client_notes: string | null;

  cancellation_reason: string | null;

  cancelled_at: string | null;

  created_at: string;

  updated_at: string;

  total_count: number;

}

export interface ProfessionalHistorySummary {

  total_appointments: number;

  completed_appointments: number;

  cancelled_appointments: number;

  no_show_appointments: number;

  completed_service_value: number;

  completed_duration_minutes: number;

}

export interface ProfessionalHistoryParams {

  startsAt: string;

  endsAt: string;

  status?: ProfessionalHistoryStatus | 'all';

  search?: string;

  limit?: number;

  offset?: number;

}

export interface ProfessionalHistoryPeriod {

  startsAt: string;

  endsAt: string;

}