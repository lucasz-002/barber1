import { createPublicCache } from '@/lib/public-cache';

import type {
  Category,
  Service,
} from '@/types/service';

import type {
  PublicProfessional,
} from '@/types/professional';

const MINUTE = 60 * 1000;

export const categoriesCache =
  createPublicCache<Category[]>(
    5 * MINUTE,
    1
  );

export const categoryCache =
  createPublicCache<Category | null>(
    5 * MINUTE
  );

export const servicesCache =
  createPublicCache<Service[]>(
    2 * MINUTE
  );

export const teamCache =
  createPublicCache<PublicProfessional[]>(
    3 * MINUTE,
    1
  );

export function invalidateCatalogCache() {
  categoriesCache.invalidate();
  categoryCache.invalidate();
  servicesCache.invalidate();
}

export function invalidateTeamCache() {
  teamCache.invalidate();
}

export function invalidatePublicCatalogAndTeam() {
  invalidateCatalogCache();
  invalidateTeamCache();
}