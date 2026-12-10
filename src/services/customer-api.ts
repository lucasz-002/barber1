import { supabase } from '@/lib/supabase';

import type {
  Customer,
  CreateManualCustomerParams,
} from '@/types/customer';

export async function searchCustomers(
  search = '',
  limit = 50
): Promise<Customer[]> {

  const { data, error } = await supabase.rpc(
    'search_customers',
    {
      p_search: search,
      p_limit: limit,
    }
  );

  if (error) throw error;

  return data ?? [];
}

export async function createManualCustomer(
  params: CreateManualCustomerParams
): Promise<Customer> {

  const { data, error } = await supabase.rpc(
    'create_manual_customer',
    {
      p_full_name: params.fullName,
      p_phone: params.phone,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Não foi possível cadastrar o cliente.'
    );
  }

  return data;
}