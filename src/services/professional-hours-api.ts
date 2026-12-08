
import { supabase } from '@/lib/supabase';

import type {
  ProfessionalHours,
  ProfessionalHoursFormData,
} from '@/types/professional-hours';

export async function getProfessionalHours(
  professionalId: string
): Promise<ProfessionalHours[]> {

  const { data, error } = await supabase
    .from('professional_hours')
    .select('*')
    .eq('professional_id', professionalId)
    .order('day_of_week');

  if (error) throw error;

  return data ?? [];
}

export async function updateProfessionalHours(
  professionalId: string,
  hours: ProfessionalHoursFormData[]
): Promise<void> {

  const payload = hours.map((day) => ({
    day_of_week: day.day_of_week,
    is_working: day.is_working,

    start_time: day.is_working
      ? day.start_time
      : null,

    end_time: day.is_working
      ? day.end_time
      : null,
  }));

  const { error } = await supabase.rpc(
    'update_professional_hours',
    {
      p_professional_id: professionalId,
      p_hours: payload,
    }
  );

  if (error) throw error;
}
