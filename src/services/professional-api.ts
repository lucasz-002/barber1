import { supabase } from '@/lib/supabase';

import type {
  Professional,
  ProfessionalFormData,
} from '@/types/professional';

export async function getProfessionals(): Promise<Professional[]> {
  const { data, error } = await supabase
    .from('professionals')
    .select('*')
    .order('name');

  if (error) throw error;

  return data ?? [];
}

export async function createProfessional(
  professional: ProfessionalFormData
): Promise<Professional> {
  const { data, error } = await supabase
    .from('professionals')
    .insert(professional)
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function updateProfessional(
  id: string,
  professional: ProfessionalFormData
): Promise<Professional> {
  const { data, error } = await supabase
    .from('professionals')
    .update(professional)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function toggleProfessionalStatus(
  id: string,
  active: boolean
): Promise<void> {
  const { error } = await supabase
    .from('professionals')
    .update({ active })
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
}
