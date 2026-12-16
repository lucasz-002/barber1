import { supabase } from '@/lib/supabase';

import type {
  FinancialAuditEvent,
  FinancialAuditParams,
} from '@/types/financial-audit';

export async function getFinancialAuditHistory(
  params: FinancialAuditParams = {}
): Promise<{
  items: FinancialAuditEvent[];
  total: number;
}> {

  const { data, error } = await supabase.rpc(
    'get_financial_audit_history',
    {
      p_limit: params.limit ?? 20,
      p_offset: params.offset ?? 0,
      p_entity_type: params.entityType ?? null,
      p_entity_id: params.entityId ?? null,
      p_action: params.action ?? null,
    }
  );

  if (error) throw error;

  const items = (
    (data ?? []) as FinancialAuditEvent[]
  ).map(item => ({
    ...item,
    event_number: Number(item.event_number),
    total_count: Number(item.total_count),
  }));

  return {
    items,
    total: items[0]?.total_count ?? 0,
  };

}