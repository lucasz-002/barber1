import type {
  AppointmentStatus,
} from '@/types/appointment';

export interface ProfessionalAppointment {

  id: string;

  customer_id: string;

  client_id: string | null;

  client_name: string;

  client_phone: string | null;

  professional_id: string;

  professional_name: string;

  professional_specialty: string;

  service_id: string;

  service_name: string;

  category_id: string;

  category_name: string;

  service_price: number;

  duration_minutes: number;

  starts_at: string;

  ends_at: string;

  status: AppointmentStatus;

  client_notes: string | null;

  cancellation_reason: string | null;

  cancelled_at: string | null;

  created_at: string;

  updated_at: string;

}

export type ProfessionalAgendaView =
  | 'day'
  | 'week';

export interface ProfessionalAppointmentFilters {

  status: AppointmentStatus | 'all';

  search: string;

}