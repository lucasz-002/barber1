import { supabase } from '@/lib/supabase';

import type {

  ProfessionalCustomer,

  ProfessionalCustomersParams,

  ProfessionalCustomersSummary,

  ProfessionalCustomerHistoryItem,

  ProfessionalCustomerHistoryParams,

} from '@/types/professional-customer';

// CONSULTAR CLIENTES ATENDIDOS

export async function getProfessionalCustomers(
  params: ProfessionalCustomersParams = {}
): Promise<ProfessionalCustomer[]> {

  const { data, error } = await supabase.rpc(

    'get_professional_customers',

    {

      p_search: params.search ?? '',

      p_sort: params.sort ?? 'recent',

      p_limit: params.limit ?? 30,

      p_offset: params.offset ?? 0,

    }

  );

  if (error) {
    throw error;
  }

  const rows =
    (data ?? []) as ProfessionalCustomer[];

  return rows.map((item) => ({

    ...item,

    completed_appointments:
      Number(item.completed_appointments),

    completed_service_value:
      Number(item.completed_service_value),

    total_count:
      Number(item.total_count),

  }));

}

// CONSULTAR INDICADORES DOS CLIENTES

export async function getProfessionalCustomersSummary():
  Promise<ProfessionalCustomersSummary> {

  const { data, error } = await supabase.rpc(

    'get_professional_customers_summary'

  );

  if (error) {
    throw error;
  }

  const summary = data?.[0];

  if (!summary) {

    throw new Error(
      'Não foi possível consultar os indicadores dos clientes.'
    );

  }

  return {

    total_customers:
      Number(summary.total_customers),

    recurring_customers:
      Number(summary.recurring_customers),

    single_visit_customers:
      Number(summary.single_visit_customers),

    total_completed_appointments:
      Number(summary.total_completed_appointments),

    average_appointments_per_customer:
      Number(
        summary.average_appointments_per_customer
      ),

  };

}

// CONSULTAR HISTÓRICO INDIVIDUAL

export async function getProfessionalCustomerHistory(
  params: ProfessionalCustomerHistoryParams
): Promise<ProfessionalCustomerHistoryItem[]> {

  const { data, error } = await supabase.rpc(

    'get_professional_customer_history',

    {

      p_customer_id: params.customerId,

      p_limit: params.limit ?? 30,

      p_offset: params.offset ?? 0,

    }

  );

  if (error) {
    throw error;
  }

  const rows =
    (data ?? []) as ProfessionalCustomerHistoryItem[];

  return rows.map((item) => ({

    ...item,

    service_price:
      Number(item.service_price),

    duration_minutes:
      Number(item.duration_minutes),

    total_count:
      Number(item.total_count),

  }));

}