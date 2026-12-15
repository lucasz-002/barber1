import { supabase } from '@/lib/supabase';

import type {
  FinancialDashboard,
  FinancialDateRange,
  FinancialGroup,
  FinancialSummary,
} from '@/types/financial-dashboard';

function normalizeGroups(
  items: FinancialGroup[]
): FinancialGroup[] {

  return items.map(item => ({
    ...item,
    amount: Number(item.amount),
    count: Number(item.count),
  }));

}

export async function getFinancialDashboard(
  range: FinancialDateRange
): Promise<FinancialDashboard> {

  const { data, error } = await supabase.rpc(
    'get_financial_dashboard',
    {
      p_start_date: range.startDate,
      p_end_date: range.endDate,
    }
  );

  if (error) throw error;

  if (!data?.summary) {
    throw new Error(
      'Não foi possível carregar os dados financeiros.'
    );
  }

  const result = data as FinancialDashboard;

  const summary = Object.fromEntries(
    Object.entries(result.summary).map(
      ([key, value]) => [key, Number(value)]
    )
  ) as unknown as FinancialSummary;

  return {

    summary,

    daily: (result.daily ?? []).map(item => ({
      ...item,
      revenue: Number(item.revenue),
      expenses: Number(item.expenses),
      reversals: Number(item.reversals),
    })),

    professionals: normalizeGroups(
      result.professionals ?? []
    ),

    categories: normalizeGroups(
      result.categories ?? []
    ),

    payment_methods: normalizeGroups(
      result.payment_methods ?? []
    ),

    expense_categories: normalizeGroups(
      result.expense_categories ?? []
    ),

    services: normalizeGroups(
      result.services ?? []
    ),

  };

}