import { supabase } from '@/lib/supabase';

import type {

  ProfessionalHistoryItem,

  ProfessionalHistoryParams,

  ProfessionalHistoryPeriod,

  ProfessionalHistorySummary,

} from '@/types/professional-history';

// CONSULTAR HISTÓRICO PROFISSIONAL

export async function getProfessionalHistory(
  params: ProfessionalHistoryParams
): Promise<ProfessionalHistoryItem[]> {

  const { data, error } = await supabase.rpc(

    'get_professional_history',

    {

      p_starts_at: params.startsAt,

      p_ends_at: params.endsAt,

      p_status:
        !params.status ||
        params.status === 'all'
          ? null
          : params.status,

      p_search: params.search ?? '',

      p_limit: params.limit ?? 30,

      p_offset: params.offset ?? 0,

    }

  );

  if (error) {
    throw error;
  }

  const rows =
    (data ?? []) as ProfessionalHistoryItem[];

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

// CONSULTAR INDICADORES DO HISTÓRICO

export async function getProfessionalHistorySummary(
  params: ProfessionalHistoryPeriod
): Promise<ProfessionalHistorySummary> {

  const { data, error } = await supabase.rpc(

    'get_professional_history_summary',

    {

      p_starts_at: params.startsAt,

      p_ends_at: params.endsAt,

    }

  );

  if (error) {
    throw error;
  }

  const summary = data?.[0];

  if (!summary) {

    throw new Error(
      'Não foi possível consultar os indicadores do histórico.'
    );

  }

  return {

    total_appointments:
      Number(summary.total_appointments),

    completed_appointments:
      Number(summary.completed_appointments),

    cancelled_appointments:
      Number(summary.cancelled_appointments),

    no_show_appointments:
      Number(summary.no_show_appointments),

    completed_service_value:
      Number(summary.completed_service_value),

    completed_duration_minutes:
      Number(summary.completed_duration_minutes),

  };

}