import { supabase } from '@/lib/supabase';

import type {
  Customer,
  CreateManualCustomerParams,
} from '@/types/customer';

interface SearchCustomersPageParams {
  search?: string;
  page?: number;
  pageSize?: number;
}

interface CustomersPage {
  customers: Customer[];
  hasNext: boolean;
}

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

export async function searchCustomersPage({
  search = '',
  page = 0,
  pageSize = 20,
}: SearchCustomersPageParams = {}): Promise<CustomersPage> {

  const safePage = Number.isFinite(page)
    ? Math.max(0, Math.floor(page))
    : 0;

  const safePageSize = Number.isFinite(pageSize)
    ? Math.min(99, Math.max(1, Math.floor(pageSize)))
    : 20;

  const { data, error } = await supabase.rpc(
    'search_customers_paginated',
    {
      p_search: search.trim(),
      p_limit: safePageSize + 1,
      p_offset: safePage * safePageSize,
    }
  );

  if (error) throw error;

  const customers: Customer[] = data ?? [];

  return {
    customers: customers.slice(0, safePageSize),
    hasNext: customers.length > safePageSize,
  };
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