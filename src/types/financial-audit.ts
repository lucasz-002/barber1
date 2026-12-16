import type {
  Expense,
  ServicePayment,
} from '@/types/finance';

export type FinancialEntityType =
  | 'expense'
  | 'service_payment';

export type FinancialAuditAction =
  | 'created'
  | 'updated'
  | 'deactivated'
  | 'reactivated'
  | 'registered'
  | 'reversed';

export type FinancialSnapshot =
  Partial<Expense & ServicePayment>;

export interface FinancialAuditEvent {

  id: string;
  event_number: number;
  entity_type: FinancialEntityType;
  entity_id: string;
  action: FinancialAuditAction;

  previous_data: FinancialSnapshot | null;
  new_data: FinancialSnapshot;

  changed_by: string | null;
  changed_by_name: string | null;

  created_at: string;
  total_count: number;

}

export interface FinancialAuditParams {

  limit?: number;
  offset?: number;
  entityType?: FinancialEntityType;
  entityId?: string;
  action?: FinancialAuditAction;

}

export const FINANCIAL_ENTITY_LABELS:
  Record<FinancialEntityType, string> = {

  expense: 'Despesa',
  service_payment: 'Pagamento',

};

export const FINANCIAL_ACTION_LABELS:
  Record<FinancialAuditAction, string> = {

  created: 'Despesa cadastrada',
  updated: 'Despesa atualizada',
  deactivated: 'Despesa desativada',
  reactivated: 'Despesa reativada',
  registered: 'Pagamento registrado',
  reversed: 'Pagamento estornado',

};

export const FINANCIAL_ACTION_COLORS:
  Record<FinancialAuditAction, string> = {

  created: '#4ADE80',
  updated: '#C8A45D',
  deactivated: '#F87171',
  reactivated: '#4ADE80',
  registered: '#4ADE80',
  reversed: '#F87171',

};