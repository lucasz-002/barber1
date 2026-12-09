import { supabase } from '@/lib/supabase';

import type {
  ScheduleBlock,
  ScheduleBlockFormData,
  ScheduleBlockWithProfessional,
} from '@/types/schedule-block';

export async function getScheduleBlocks():
  Promise<ScheduleBlockWithProfessional[]> {

  const { data, error } = await supabase
    .from('schedule_blocks')
    .select(`
      *,
      professionals (
        id,
        name,
        specialty
      )
    `)
    .order('starts_at', {
      ascending: true,
    });

  if (error) throw error;

  return (data ?? []).map((item) => ({
    ...item,
    professionals: Array.isArray(item.professionals)
      ? item.professionals[0] ?? null
      : item.professionals ?? null,
  }));
}

export async function createScheduleBlock(
  payload: ScheduleBlockFormData
): Promise<ScheduleBlock> {

  const { data, error } = await supabase
    .from('schedule_blocks')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw error;

  return data;
}

export async function updateScheduleBlock(
  id: string,
  payload: ScheduleBlockFormData
): Promise<ScheduleBlock> {

  const { data, error } = await supabase
    .from('schedule_blocks')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;

  return data;
}

export async function toggleScheduleBlockStatus(
  id: string,
  active: boolean
): Promise<void> {

  const { error } = await supabase
    .from('schedule_blocks')
    .update({ active })
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}

export async function getScheduleBlocksByPeriod(
  startsAt: string,
  endsAt: string
): Promise<ScheduleBlock[]> {

  const { data, error } = await supabase
    .from('schedule_blocks')
    .select('*')
    .eq('active', true)
    .lt('starts_at', endsAt)
    .gt('ends_at', startsAt)
    .order('starts_at');

  if (error) throw error;

  return data ?? [];
}
