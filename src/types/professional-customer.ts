export type ProfessionalCustomerSort =
  'recent' | 'frequent' | 'name';

export interface ProfessionalCustomer {

  customer_id: string;

  client_id: string | null;

  client_name: string;

  client_phone: string | null;

  active: boolean;

  completed_appointments: number;

  first_appointment_at: string;

  last_appointment_at: string;

  last_service_name: string;

  completed_service_value: number;

  total_count: number;

}

export interface ProfessionalCustomersSummary {

  total_customers: number;

  recurring_customers: number;

  single_visit_customers: number;

  total_completed_appointments: number;

  average_appointments_per_customer: number;

}

export interface ProfessionalCustomersParams {

  search?: string;

  sort?: ProfessionalCustomerSort;

  limit?: number;

  offset?: number;

}

export interface ProfessionalCustomerHistoryItem {

  id: string;

  customer_id: string;

  service_id: string;

  service_name: string;

  service_price: number;

  duration_minutes: number;

  starts_at: string;

  ends_at: string;

  status: 'completed';

  client_notes: string | null;

  total_count: number;

}

export interface ProfessionalCustomerHistoryParams {

  customerId: string;

  limit?: number;

  offset?: number;

}