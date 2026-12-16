
import { supabase } from '@/lib/supabase';

import type {
  ServicePayment,
  AdminServicePayment,
  ServicePaymentParams,
  RegisterPaymentParams,
  Expense,
  ExpenseFormData,
} from '@/types/finance';

// LISTAR PAGAMENTOS

export async function getAdminServicePayments(
  params: ServicePaymentParams = {}
): Promise<AdminServicePayment[]> {

  const { data, error } = await supabase.rpc(
    'get_admin_service_payments',
    {
      p_limit: params.limit ?? 30,
      p_offset: params.offset ?? 0,
      p_status: params.status ?? 'all',
      p_search: params.search ?? '',
    }
  );

  if (error) throw error;

  return ((data ?? []) as AdminServicePayment[])
    .map(item => ({
      ...item,
      service_price: Number(item.service_price),
      amount: item.amount === null
        ? null
        : Number(item.amount),
      total_count: Number(item.total_count),
    }));

}

// REGISTRAR PAGAMENTO

export async function registerServicePayment(
  params: RegisterPaymentParams
): Promise<ServicePayment> {

  const { data, error } = await supabase.rpc(
    'register_service_payment',
    {
      p_appointment_id: params.appointmentId,
      p_payment_method: params.paymentMethod,
      p_notes: params.notes ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error('Pagamento não registrado.');
  }

  return {
    ...data,
    amount: Number(data.amount),
  } as ServicePayment;

}

// ESTORNAR PAGAMENTO

export async function reverseServicePayment(
  paymentId: string,
  reason: string
): Promise<ServicePayment> {

  const { data, error } = await supabase.rpc(
    'reverse_service_payment',
    {
      p_payment_id: paymentId,
      p_reason: reason,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error('Estorno não registrado.');
  }

  return {
    ...data,
    amount: Number(data.amount),
  } as ServicePayment;

}

// NORMALIZAR DESPESA

function normalizeExpense(item: Expense): Expense {

  return {
    ...item,
    amount: Number(item.amount),
    version: Number(item.version),
  };

}

// IDENTIFICAR CONFLITO DE VERSÃO

export function isExpenseConflict(
  error: unknown
): boolean {

  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'PT409'
  );

}

// LISTAR DESPESAS

export async function getExpenses(
  limit = 30,
  offset = 0
): Promise<Expense[]> {

  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('paid_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return ((data ?? []) as Expense[])
    .map(normalizeExpense);

}

// CADASTRAR DESPESA

export async function createExpense(
  expense: ExpenseFormData
): Promise<Expense> {

  const { data, error } = await supabase.rpc(
    'create_expense',
    {
      p_description: expense.description,
      p_category: expense.category,
      p_amount: expense.amount,
      p_payment_method: expense.payment_method,
      p_paid_at: expense.paid_at,
      p_notes: expense.notes ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error('Despesa não cadastrada.');
  }

  return normalizeExpense(data as Expense);

}

// ATUALIZAR DESPESA

export async function updateExpense(
  id: string,
  expense: ExpenseFormData,
  expectedVersion: number
): Promise<Expense> {

  const { data, error } = await supabase.rpc(
    'update_expense',
    {
      p_expense_id: id,
      p_expected_version: expectedVersion,
      p_description: expense.description,
      p_category: expense.category,
      p_amount: expense.amount,
      p_payment_method: expense.payment_method,
      p_paid_at: expense.paid_at,
      p_notes: expense.notes ?? null,
    }
  );

  if (error) throw error;

  if (!data) {
    throw new Error('Despesa não atualizada.');
  }

  return normalizeExpense(data as Expense);

}

// ATIVAR OU DESATIVAR DESPESA

export async function toggleExpenseStatus(
  id: string,
  active: boolean,
  expectedVersion: number
): Promise<void> {

  const { error } = await supabase.rpc(
    'toggle_expense_status',
    {
      p_expense_id: id,
      p_active: active,
      p_expected_version: expectedVersion,
    }
  );

  if (error) throw error;

}

// PESQUISAR DESPESAS

export async function searchExpenses(
  params: {
    search?: string;
    active?: boolean;
    category?: Expense['category'];
    limit?: number;
    offset?: number;
  } = {}
): Promise<{
  items: Expense[];
  total: number;
}> {

  const limit = params.limit ?? 20;
  const offset = params.offset ?? 0;

  let query = supabase
    .from('expenses')
    .select('*', { count: 'exact' });

  if (params.active !== undefined) {
    query = query.eq('active', params.active);
  }

  if (params.category) {
    query = query.eq('category', params.category);
  }

  const search = params.search?.trim();

  if (search) {
    query = query.ilike(
      'description',
      `%${search.replace(/[\\%_]/g, '\\$&')}%`
    );
  }

  const { data, error, count } = await query
    .order('paid_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return {
    items: ((data ?? []) as Expense[])
      .map(normalizeExpense),
    total: count ?? 0,
  };

}
