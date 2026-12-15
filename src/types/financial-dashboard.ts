export type FinancialPeriod =
  | 'today'
  | 'week'
  | 'month'
  | 'year'
  | 'custom';

export interface FinancialDateRange {
  startDate: string;
  endDate: string;
}

export interface FinancialSummary {

  gross_revenue: number;
  reversed_amount: number;
  net_revenue: number;
  total_expenses: number;
  cash_result: number;
  pending_amount: number;

  payment_count: number;
  pending_count: number;
  completed_count: number;
  reversal_count: number;

  average_payment: number;

}

export interface FinancialDaily {

  day: string;
  revenue: number;
  expenses: number;
  reversals: number;

}

export interface FinancialGroup {

  id?: string;
  name: string;
  amount: number;
  count: number;

}

export interface FinancialDashboard {

  summary: FinancialSummary;

  daily: FinancialDaily[];

  professionals: FinancialGroup[];

  categories: FinancialGroup[];

  payment_methods: FinancialGroup[];

  expense_categories: FinancialGroup[];

  services: FinancialGroup[];

}