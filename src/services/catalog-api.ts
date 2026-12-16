import { supabase } from '@/lib/supabase';

import {
  categoriesCache,
  categoryCache,
  servicesCache,
} from '@/lib/catalog-cache';

import type {
  CacheRequestOptions,
} from '@/lib/public-cache';

import type {
  Category,
  Service,
} from '@/types/service';

// ==============================
// CATEGORIAS PÚBLICAS
// ==============================

export async function getPublicCategories(
  options: CacheRequestOptions = {}
): Promise<Category[]> {

  return categoriesCache.get(
    'categories',
    async () => {

      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('active', true)
        .neq('slug', 'bebidas')
        .order('name');

      if (error) throw error;

      return data ?? [];
    },
    options
  );
}

// ==============================
// CATEGORIA POR SLUG
// ==============================

export async function getPublicCategory(
  slug: string,
  options: CacheRequestOptions = {}
): Promise<Category | null> {

  if (!slug || slug === 'bebidas') {
    return null;
  }

  return categoryCache.get(
    slug,
    async () => {

      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .eq('active', true)
        .maybeSingle();

      if (error) throw error;

      return data;
    },
    options
  );
}

// ==============================
// SERVIÇOS PÚBLICOS
// ==============================

export async function getPublicServices(
  categoryId: string,
  options: CacheRequestOptions = {}
): Promise<Service[]> {

  if (!categoryId) {
    return [];
  }

  return servicesCache.get(
    categoryId,
    async () => {

      const { data, error } = await supabase
        .from('services')
        .select('*, categories!inner(active, slug)')
        .eq('category_id', categoryId)
        .eq('active', true)
        .eq('categories.active', true)
        .neq('categories.slug', 'bebidas')
        .order('name');

      if (error) throw error;

      return data ?? [];
    },
    options
  );
}