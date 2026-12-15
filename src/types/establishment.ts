export interface EstablishmentSettings {

  id: number;

  business_name: string;
  description: string;

  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;

  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;

  created_at: string;
  updated_at: string;

}

export interface EstablishmentFormData {

  business_name: string;
  description: string;

  phone: string;
  whatsapp: string;
  instagram: string;

  address: string;
  city: string;
  state: string;
  postal_code: string;

  slot_interval_minutes: string;
  max_advance_days: string;
  min_advance_minutes: string;

}

export const DEFAULT_ESTABLISHMENT: EstablishmentSettings = {

  id: 1,

  business_name: 'BARBER',

  description:
    'Estilo, cuidado e excelência em cada detalhe.',

  phone: null,
  whatsapp: null,
  instagram: null,

  address: null,
  city: null,
  state: null,
  postal_code: null,

  created_at: '',
  updated_at: '',

};