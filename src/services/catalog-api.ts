
import { supabase } from '@/lib/supabase';

import type {
  Category,
  Service,
} from '@/types/service';

export async function getPublicCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('active', true)
    .order('name');

  if (error) throw error;

  return data ?? [];
}

export async function getPublicCategory(
  slug: string
): Promise<Category | null> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (error) throw error;

  return data;
}

export async function getPublicServices(
  categoryId: string
): Promise<Service[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*, categories!inner(active)')
    .eq('category_id', categoryId)
    .eq('active', true)
    .eq('categories.active', true)
    .order('name');

  if (error) throw error;

  return data ?? [];
}
