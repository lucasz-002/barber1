export interface Customer {
  id: string;
  profile_id: string | null;
  full_name: string;
  phone: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateManualCustomerParams {
  fullName: string;
  phone: string;
}