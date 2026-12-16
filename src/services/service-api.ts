import { supabase } from '@/lib/supabase';

import {
  invalidatePublicCatalogAndTeam,
} from '@/lib/catalog-cache';

import type {
  Service,
  ServiceFormData,
  ServiceWithCategory,
} from '@/types/service';

// Reutiliza a consulta administrativa
// de categorias sem duplicar sua implementação.

export { getCategories } from './category-api';

export async function getServices():
  Promise<ServiceWithCategory[]> {

  const { data, error } = await supabase
    .from('services')
    .select('*, categories(*)')
    .order('name');

  if (error) throw error;

  return (data ?? []) as ServiceWithCategory[];
}

export async function createService(
  service: ServiceFormData
): Promise<Service> {

  const { data, error } = await supabase
    .from('services')
    .insert(service)
    .select()
    .single();

  if (error) throw error;

  invalidatePublicCatalogAndTeam();

  return data;
}

export async function updateService(
  id: string,
  service: ServiceFormData
): Promise<Service> {

  const { data, error } = await supabase
    .from('services')
    .update(service)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  invalidatePublicCatalogAndTeam();

  return data;
}

export async function toggleServiceStatus(
  id: string,
  active: boolean
): Promise<void> {

  const { error } = await supabase
    .from('services')
    .update({ active })
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;

  invalidatePublicCatalogAndTeam();
}