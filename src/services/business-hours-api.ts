
import { supabase } from '@/lib/supabase';

import type {
  BusinessHours,
  BusinessHoursFormData,
} from '@/types/business-hours';

export async function getBusinessHours():
  Promise<BusinessHours[]> {

  const { data, error } = await supabase
    .from('business_hours')
    .select('*')
    .order('day_of_week');

  if (error) throw error;

  return data ?? [];
}

export async function updateBusinessHours(
  hours: BusinessHoursFormData[]
): Promise<void> {

  const payload = hours.map((item) => ({
    day_of_week: item.day_of_week,
    is_open: item.is_open,

    opening_time: item.is_open
      ? item.opening_time
      : null,

    closing_time: item.is_open
      ? item.closing_time
      : null,
  }));

  const { error } = await supabase.rpc(
    'update_business_hours',
    {
      p_hours: payload,
    }
  );

  if (error) throw error;
}
