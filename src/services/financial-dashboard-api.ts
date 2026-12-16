import { supabase } from '@/lib/supabase';

import type {
  FinancialDashboard,
  FinancialDateRange,
  FinancialDaily,
  FinancialGroup,
  FinancialSummary,
} from '@/types/financial-dashboard';

function invalidData(field: string): never {

  throw new Error(
    `Dados financeiros inválidos: ${field}.`
  );

}

function readObject(
  value: unknown,
  field: string
): Record<string, unknown> {

  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value)
  ) {
    return invalidData(field);
  }

  return value as Record<string, unknown>;

}

function readNumber(
  value: unknown,
  field: string,
  allowNegative = false
): number {

  if (
    typeof value !== 'number' &&
    typeof value !== 'string'
  ) {
    return invalidData(field);
  }

  if (
    typeof value === 'string' &&
    !/^-?\d+(\.\d+)?$/.test(value.trim())
  ) {
    return invalidData(field);
  }

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    (!allowNegative && number < 0)
  ) {
    return invalidData(field);
  }

  return number;

}

function readCount(
  value: unknown,
  field: string
): number {

  const count = readNumber(value, field);

  if (!Number.isSafeInteger(count)) {
    return invalidData(field);
  }

  return count;

}

function readText(
  value: unknown,
  field: string
): string {

  if (
    typeof value !== 'string' ||
    value.trim().length === 0
  ) {
    return invalidData(field);
  }

  return value;

}

function readArray(
  value: unknown,
  field: string
): unknown[] {

  if (!Array.isArray(value)) {
    return invalidData(field);
  }

  return value;

}

function normalizeSummary(
  value: unknown
): FinancialSummary {

  const item = readObject(value, 'summary');

  return {

    gross_revenue: readNumber(
      item.gross_revenue,
      'gross_revenue'
    ),

    reversed_amount: readNumber(
      item.reversed_amount,
      'reversed_amount'
    ),

    net_revenue: readNumber(
      item.net_revenue,
      'net_revenue',
      true
    ),

    total_expenses: readNumber(
      item.total_expenses,
      'total_expenses'
    ),

    cash_result: readNumber(
      item.cash_result,
      'cash_result',
      true
    ),

    pending_amount: readNumber(
      item.pending_amount,
      'pending_amount'
    ),

    payment_count: readCount(
      item.payment_count,
      'payment_count'
    ),

    pending_count: readCount(
      item.pending_count,
      'pending_count'
    ),

    completed_count: readCount(
      item.completed_count,
      'completed_count'
    ),

    reversal_count: readCount(
      item.reversal_count,
      'reversal_count'
    ),

    average_payment: readNumber(
      item.average_payment,
      'average_payment'
    ),

  };

}

function normalizeDaily(
  value: unknown
): FinancialDaily[] {

  return readArray(value, 'daily').map(
    (entry, index) => {

      const field = `daily[${index}]`;

      const item = readObject(entry, field);

      const day = readText(
        item.day,
        `${field}.day`
      );

      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
        return invalidData(`${field}.day`);
      }

      return {

        day,

        revenue: readNumber(
          item.revenue,
          `${field}.revenue`
        ),

        expenses: readNumber(
          item.expenses,
          `${field}.expenses`
        ),

        reversals: readNumber(
          item.reversals,
          `${field}.reversals`
        ),

      };

    }
  );

}

function normalizeGroups(
  value: unknown,
  field: string
): FinancialGroup[] {

  return readArray(value, field).map(
    (entry, index) => {

      const path = `${field}[${index}]`;

      const item = readObject(entry, path);

      return {

        ...(item.id !== undefined
          ? {
              id: readText(
                item.id,
                `${path}.id`
              ),
            }
          : {}),

        name: readText(
          item.name,
          `${path}.name`
        ),

        amount: readNumber(
          item.amount,
          `${path}.amount`
        ),

        count: readCount(
          item.count,
          `${path}.count`
        ),

      };

    }
  );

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

  const result = readObject(
    data,
    'financial_dashboard'
  );

  return {

    summary: normalizeSummary(result.summary),

    daily: normalizeDaily(result.daily),

    professionals: normalizeGroups(
      result.professionals,
      'professionals'
    ),

    categories: normalizeGroups(
      result.categories,
      'categories'
    ),

    payment_methods: normalizeGroups(
      result.payment_methods,
      'payment_methods'
    ),

    expense_categories: normalizeGroups(
      result.expense_categories,
      'expense_categories'
    ),

    services: normalizeGroups(
      result.services,
      'services'
    ),

  };

}