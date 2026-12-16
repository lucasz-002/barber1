import { supabase } from '@/lib/supabase';

import {
  FunctionsHttpError,
} from '@supabase/supabase-js';

import {
  invalidateTeamCache,
} from '@/lib/catalog-cache';

import type {
  Professional,
  ProfessionalFormData,
} from '@/types/professional';

export async function getProfessionals():
  Promise<Professional[]> {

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

  invalidateTeamCache();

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

  invalidateTeamCache();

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

  invalidateTeamCache();
}

export async function getProfessionalServiceIds(
  professionalId: string
): Promise<string[]> {

  const { data, error } = await supabase
    .from('professional_services')
    .select('service_id')
    .eq('professional_id', professionalId);

  if (error) throw error;

  return (data ?? []).map(
    (item) => item.service_id
  );
}

export async function setProfessionalServices(
  professionalId: string,
  serviceIds: string[]
): Promise<void> {

  const { error } = await supabase.rpc(
    'set_professional_services',
    {
      p_professional_id: professionalId,
      p_service_ids: serviceIds,
    }
  );

  if (error) throw error;

  invalidateTeamCache();
}

export interface CreateProfessionalAccountData {
  professionalId: string;
  email: string;
  phone: string;
}

export interface CreateProfessionalAccountResult {
  success: boolean;
  message: string;
  professionalId: string;
  userId: string;
}

export async function createProfessionalAccount(
  account: CreateProfessionalAccountData
): Promise<CreateProfessionalAccountResult> {

  const { data, error } =
    await supabase.functions.invoke(
      'create-professional-account',
      {
        body: account,
      }
    );

  if (error) {

    if (error instanceof FunctionsHttpError) {

      const details = await error.context
        .json()
        .catch(() => null);

      throw new Error(
        details?.error ||
        'Não foi possível criar a conta profissional.'
      );
    }

    throw new Error(
      'Não foi possível conectar ao servidor. ' +
      'Verifique o cadastro antes de tentar novamente.'
    );
  }

  if (!data?.success) {
    throw new Error(
      data?.error ||
      'Não foi possível confirmar a criação da conta.'
    );
  }

  invalidateTeamCache();

  return data as CreateProfessionalAccountResult;
}