import { supabase } from '@/lib/supabase';

import type {
  ProfessionalBreak,
  ProfessionalBreakFormData,
  ProfessionalBreakUpdateData,
} from '@/types/professional-break';

export async function getProfessionalBreaks(
  professionalId: string
): Promise<ProfessionalBreak[]> {

  const { data, error } = await supabase
    .from('professional_breaks')
    .select('*')
    .eq('professional_id', professionalId)
    .order('day_of_week')
    .order('start_time');

  if (error) throw error;

  return data ?? [];
}

export async function createProfessionalBreak(
  payload: ProfessionalBreakFormData
): Promise<ProfessionalBreak> {

  const { data, error } = await supabase
    .from('professional_breaks')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function updateProfessionalBreak(
  id: string,
  payload: ProfessionalBreakUpdateData
): Promise<ProfessionalBreak> {

  const { data, error } = await supabase
    .from('professional_breaks')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function deleteProfessionalBreak(
  id: string
): Promise<void> {

  const { error } = await supabase
    .from('professional_breaks')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}