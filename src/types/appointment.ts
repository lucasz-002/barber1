export type AppointmentStatus =
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export interface Appointment {
  id: string;
  customer_id: string;
  client_id: string | null;
  professional_id: string;
  service_id: string;
  service_name: string;
  service_price: number;
  duration_minutes: number;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  client_notes: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  cancelled_by: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  request_id: string | null;
}

export interface CreateAppointmentParams {
  professionalId: string;
  serviceId: string;
  startsAt: string;
  expectedPrice: number;
  expectedDurationMinutes: number;
  requestId: string;
  clientNotes?: string | null;
}

export interface CreateAdminAppointmentParams
  extends CreateAppointmentParams {
  customerId: string;
}

export interface CancelAppointmentParams {
  appointmentId: string;
  reason?: string | null;
}

export const APPOINTMENT_STATUS_LABELS:
  Record<AppointmentStatus, string> = {
    confirmed: 'Confirmado',
    in_progress: 'Em atendimento',
    completed: 'Concluído',
    cancelled: 'Cancelado',
    no_show: 'Não compareceu',
  };

export const APPOINTMENT_STATUS_COLORS:
  Record<AppointmentStatus, string> = {
    confirmed: '#C8A45D',
    in_progress: '#60A5FA',
    completed: '#4ADE80',
    cancelled: '#F87171',
    no_show: '#AAAAAA',
  };