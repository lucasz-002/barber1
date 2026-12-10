import { supabase } from '@/lib/supabase';

import type {
  ProfessionalAppointment,
} from '@/types/professional-appointment';

export async function getCurrentProfessionalId():
  Promise<string | null> {

  const { data, error } = await supabase.rpc(
    'get_current_professional_id'
  );

  if (error) {
    throw error;
  }

  return data ?? null;

}

export async function getProfessionalAppointments(
  startsAt: string,
  endsAt: string
): Promise<ProfessionalAppointment[]> {

  const { data, error } = await supabase.rpc(

    'get_professional_appointments',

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