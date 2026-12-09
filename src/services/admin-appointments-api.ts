import { supabase } from '@/lib/supabase';

import type {
  AdminAppointment,
} from '@/types/admin-appointment';

export async function getAdminAppointments(
  startsAt: string,
  endsAt: string
): Promise<AdminAppointment[]> {

  const { data, error } = await supabase.rpc(
    'get_admin_appointments',
    {
      p_starts_at: startsAt,
      p_ends_at: endsAt,
    }
  );

  if (error) {
    throw error;
  }

  return data ?? [];
}