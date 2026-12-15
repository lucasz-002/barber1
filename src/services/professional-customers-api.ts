import { supabase } from '@/lib/supabase';

import type {
  ProfessionalCustomersParams,
  ProfessionalCustomersResult,
  ProfessionalCustomerHistoryItem,
} from '@/types/professional-customer';

export async function getProfessionalCustomers(
  params: ProfessionalCustomersParams = {}
): Promise<ProfessionalCustomersResult> {

  const { data, error } = await supabase.rpc(
    'get_professional_customer_portfolio',
    {
      p_search: params.search ?? '',
      p_sort: params.sort ?? 'recent',
      p_recurring: params.recurring ?? false,
      p_limit: params.limit ?? 30,
      p_offset: params.offset ?? 0,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Não foi possível carregar os clientes.'
    );
  }

  const result = data as ProfessionalCustomersResult;

  return {
    customers: result.customers.map(item => ({
      ...item,
      total_appointments:
        Number(item.total_appointments),
    })),

    total_count: Number(result.total_count),

    summary: {
      total_customers:
        Number(result.summary.total_customers),

      recurring_customers:
        Number(result.summary.recurring_customers),

      total_appointments:
        Number(result.summary.total_appointments),

      average_appointments:
        Number(result.summary.average_appointments),
    },
  };
}

export async function getProfessionalCustomerHistory(
  customerId: string,
  limit = 30,
  offset = 0
): Promise<ProfessionalCustomerHistoryItem[]> {

  const { data, error } = await supabase.rpc(
    'get_professional_customer_portfolio_history',
    {
      p_customer_id: customerId,
      p_limit: limit,
      p_offset: offset,
    }
  );

  if (error) throw error;

  const rows =
    (data ?? []) as ProfessionalCustomerHistoryItem[];

  return rows.map(item => ({
    ...item,
    service_price: Number(item.service_price),
    duration_minutes: Number(item.duration_minutes),
    total_count: Number(item.total_count),
  }));
}