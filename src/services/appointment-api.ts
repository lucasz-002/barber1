import { supabase } from '@/lib/supabase';

import type {
  Appointment,
} from '@/types/appointment';

export async function getAppointments():
  Promise<Appointment[]> {

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .order('starts_at', {
      ascending: true,
    });

  if (error) throw error;

  return data ?? [];
}

export async function getAppointmentById(
  id: string
): Promise<Appointment | null> {

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

export async function getAppointmentsByPeriod(
  startsAt: string,
  endsAt: string
): Promise<Appointment[]> {

  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .lt('starts_at', endsAt)
    .gt('ends_at', startsAt)
    .order('starts_at', {
      ascending: true,
    });

  if (error) throw error;

  return data ?? [];
}