export type PaymentMethod =
  | 'pix'
  | 'cash'
  | 'debit_card'
  | 'credit_card';

export type PaymentStatus =
  | 'paid'
  | 'pending';

export type ExpenseCategory =
  | 'rent'
  | 'electricity'
  | 'water'
  | 'internet'
  | 'materials'
  | 'maintenance'
  | 'salary'
  | 'taxes'
  | 'other';

export const PAYMENT_METHOD_LABELS:
  Record<PaymentMethod, string> = {

  pix: 'Pix',
  cash: 'Dinheiro',
  debit_card: 'Cartão de débito',
  credit_card: 'Cartão de crédito',

};

export const EXPENSE_CATEGORY_LABELS:
  Record<ExpenseCategory, string> = {

  rent: 'Aluguel',
  electricity: 'Energia',
  water: 'Água',
  internet: 'Internet',
  materials: 'Materiais',
  maintenance: 'Manutenção',
  salary: 'Salários',
  taxes: 'Impostos e taxas',
  other: 'Outros',

};

export interface ServicePayment {

  id: string;
  appointment_id: string;
  amount: number;
  payment_method: PaymentMethod;
  paid_at: string;
  notes: string | null;
  created_by: string;
  created_at: string;
  reversed_at: string | null;
  reversed_by: string | null;
  reversal_reason: string | null;

}

export interface AdminServicePayment {

  appointment_id: string;
  customer_name: string;
  professional_name: string;
  service_name: string;
  service_price: number;
  starts_at: string;
  payment_id: string | null;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  amount: number | null;
  paid_at: string | null;
  total_count: number;

}

export interface ServicePaymentParams {

  limit?: number;
  offset?: number;
  status?: PaymentStatus | 'all';
  search?: string;

}

export interface RegisterPaymentParams {

  appointmentId: string;
  paymentMethod: PaymentMethod;
  notes?: string;

}

export interface ExpenseFormData {

  description: string;
  category: ExpenseCategory;
  amount: number;
  payment_method: PaymentMethod;
  paid_at: string;
  notes: string | null;

}

export interface Expense extends ExpenseFormData {

  id: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  active: boolean;
  version: number;

}