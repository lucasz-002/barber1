import { supabase } from '@/lib/supabase';

import type {
  EstablishmentSettings,
  EstablishmentFormData,
} from '@/types/establishment';

// Validade do cache: 5 minutos.

const CACHE_TTL = 5 * 60 * 1000;

interface CacheEntry {
  data: EstablishmentSettings;
  expiresAt: number;
}

interface RequestOptions {
  forceRefresh?: boolean;
}

let cache: CacheEntry | null = null;

let pendingRequest:
  Promise<EstablishmentSettings> | null = null;

let generation = 0;

// ==============================
// CONSULTAR CACHE
// ==============================

export function getCachedEstablishmentSettings():
  EstablishmentSettings | null {

  if (!cache) {
    return null;
  }

  if (Date.now() >= cache.expiresAt) {
    return null;
  }

  return cache.data;

}

// ==============================
// INVALIDAR CACHE
// ==============================

export function invalidateEstablishmentCache() {

  generation += 1;

  cache = null;

  pendingRequest = null;

}

// ==============================
// BUSCAR CONFIGURAÇÕES
// ==============================

export async function getEstablishmentSettings(
  options: RequestOptions = {}
): Promise<EstablishmentSettings> {

  const { forceRefresh = false } = options;

  if (!forceRefresh) {

    const cached =
      getCachedEstablishmentSettings();

    if (cached) {
      return cached;
    }

  }

  if (pendingRequest) {
    return pendingRequest;
  }

  const requestGeneration = generation;

  const request = (async () => {

    const { data, error } = await supabase
      .from('establishment_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error) throw error;

    if (!data) {
      throw new Error(
        'Configurações do estabelecimento não encontradas.'
      );
    }

    const result =
      data as EstablishmentSettings;

    // Se houve uma atualização enquanto
    // a consulta estava em andamento,
    // busca novamente os dados atuais.

    if (requestGeneration !== generation) {

      return getEstablishmentSettings();

    }

    cache = {
      data: result,
      expiresAt: Date.now() + CACHE_TTL,
    };

    return result;

  })();

  pendingRequest = request;

  try {

    return await request;

  } finally {

    if (pendingRequest === request) {

      pendingRequest = null;

    }

  }

}

// ==============================
// ATUALIZAR CONFIGURAÇÕES
// ==============================

export async function updateEstablishmentSettings(
  form: EstablishmentFormData
): Promise<void> {

  const { error } = await supabase.rpc(
    'update_establishment_settings',
    {

      p_business_name:
        form.business_name.trim(),

      p_description:
        form.description.trim(),

      p_phone:
        form.phone.trim(),

      p_whatsapp:
        form.whatsapp.replace(/\D/g, ''),

      p_instagram:
        form.instagram
          .trim()
          .replace(/^@/, ''),

      p_address:
        form.address.trim(),

      p_city:
        form.city.trim(),

      p_state:
        form.state.trim().toUpperCase(),

      p_postal_code:
        form.postal_code.trim(),

      p_slot_interval_minutes:
        Number(form.slot_interval_minutes),

      p_max_advance_days:
        Number(form.max_advance_days),

      p_min_advance_minutes:
        Number(form.min_advance_minutes),

    }
  );

  if (error) throw error;

  invalidateEstablishmentCache();

}