import { supabase } from '@/lib/supabase';

import {
  invalidatePublicCatalogAndTeam,
} from '@/lib/catalog-cache';

import type {
  Category,
  CategoryFormData,
} from '@/types/service';

export async function getCategories():
  Promise<Category[]> {

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name');

  if (error) throw error;

  return data ?? [];
}

export async function createCategory(
  category: CategoryFormData
): Promise<Category> {

  const { data, error } = await supabase
    .from('categories')
    .insert(category)
    .select()
    .single();

  if (error) throw error;

  invalidatePublicCatalogAndTeam();

  return data;
}

export async function updateCategory(
  id: string,
  category: Omit<CategoryFormData, 'slug'>
): Promise<Category> {

  const { data, error } = await supabase
    .from('categories')
    .update(category)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  invalidatePublicCatalogAndTeam();

  return data;
}

export async function toggleCategoryStatus(
  id: string,
  active: boolean
): Promise<void> {

  const { error } = await supabase
    .from('categories')
    .update({ active })
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;

  invalidatePublicCatalogAndTeam();
}