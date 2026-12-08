
import { supabase } from '@/lib/supabase';

import type {
  Category,
  Service,
  ServiceFormData,
  ServiceWithCategory,
} from '@/types/service';

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name');

  if (error) throw error;

  return data ?? [];
}

export async function getServices(): Promise<ServiceWithCategory[]> {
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
}
