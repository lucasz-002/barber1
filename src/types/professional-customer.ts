export type CustomerSort =
  'recent' | 'frequency' | 'name';

export interface ProfessionalCustomer {
  customer_id: string;
  client_id: string | null;
  full_name: string;
  phone: string | null;
  total_appointments: number;
  first_appointment: string;
  last_appointment: string;
  last_service: string;
}

export interface ProfessionalCustomerSummary {
  total_customers: number;
  recurring_customers: number;
  total_appointments: number;
  average_appointments: number;
}

export interface ProfessionalCustomersResult {
  customers: ProfessionalCustomer[];
  summary: ProfessionalCustomerSummary;
  total_count: number;
}

export interface ProfessionalCustomersParams {
  search?: string;
  sort?: CustomerSort;
  recurring?: boolean;
  limit?: number;
  offset?: number;
}

export interface ProfessionalCustomerHistoryItem {
  id: string;
  service_name: string;
  service_price: number;
  duration_minutes: number;
  starts_at: string;
  ends_at: string;
  total_count: number;
}