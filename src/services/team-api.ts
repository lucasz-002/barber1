import { supabase } from '@/lib/supabase';

import { teamCache } from '@/lib/catalog-cache';

import type {
  CacheRequestOptions,
} from '@/lib/public-cache';

import type {
  PublicProfessional,
  PublicProfessionalService,
} from '@/types/professional';

function firstRelation<T>(
  relation: T | T[] | null | undefined
): T | null {

  if (Array.isArray(relation)) {
    return relation[0] ?? null;
  }

  return relation ?? null;
}

export async function getPublicProfessionals(
  options: CacheRequestOptions = {}
): Promise<PublicProfessional[]> {

  return teamCache.get(
    'professionals',
    async () => {

      const { data, error } = await supabase
        .from('professionals')
        .select(`
          id,
          name,
          specialty,
          bio,
          image_url,
          professional_services (
            services (
              id,
              name,
              active,
              categories (
                id,
                name,
                slug,
                active
              )
            )
          )
        `)
        .eq('active', true)
        .order('name');

      if (error) throw error;

      return (data ?? []).map((professional) => {

        const services:
          PublicProfessionalService[] = [];

        for (
          const link of
          professional.professional_services ?? []
        ) {

          const service =
            firstRelation(link.services);

          if (!service || !service.active) {
            continue;
          }

          const category =
            firstRelation(service.categories);

          if (
            !category ||
            !category.active ||
            category.slug === 'bebidas'
          ) {
            continue;
          }

          services.push({
            id: service.id,
            name: service.name,
            category: {
              id: category.id,
              name: category.name,
              slug: category.slug,
            },
          });
        }

        services.sort((a, b) =>
          a.name.localeCompare(b.name, 'pt-BR')
        );

        return {
          id: professional.id,
          name: professional.name,
          specialty: professional.specialty,
          bio: professional.bio,
          image_url: professional.image_url,
          services,
        };
      });
    },
    options
  );
}