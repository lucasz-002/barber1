import { supabase } from '@/lib/supabase';

import type {
  EstablishmentSettings,
  EstablishmentFormData,
} from '@/types/establishment';

export async function getEstablishmentSettings():
  Promise<EstablishmentSettings> {

  const { data, error } = await supabase
    .from('establishment_settings')
    .select('*')
    .eq('id', 1)
    .single();

  if (error) throw error;

  return data as EstablishmentSettings;

}

export async function updateEstablishmentSettings(
  form: EstablishmentFormData
): Promise<void> {

  const { error } = await supabase.rpc(
    'update_establishment_settings',
    {

      p_business_name: form.business_name.trim(),
      p_description: form.description.trim(),

      p_phone: form.phone.trim(),
      p_whatsapp: form.whatsapp.replace(/\D/g, ''),

      p_instagram: form.instagram
        .trim()
        .replace(/^@/, ''),

      p_address: form.address.trim(),
      p_city: form.city.trim(),
      p_state: form.state.trim().toUpperCase(),
      p_postal_code: form.postal_code.trim(),

      p_slot_interval_minutes:
        Number(form.slot_interval_minutes),

      p_max_advance_days:
        Number(form.max_advance_days),

      p_min_advance_minutes:
        Number(form.min_advance_minutes),

    }
  );

  if (error) throw error;

}