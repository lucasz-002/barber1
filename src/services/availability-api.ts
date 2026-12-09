import { supabase } from '@/lib/supabase';

import type {
  AvailableSlot,
  AvailabilityParams,
  BookingSettings,
  BookingCategory,
  BookingService,
  BookingProfessional,
} from '@/types/availability';

export async function getBookingSettings():
  Promise<BookingSettings> {

  const { data, error } = await supabase
    .from('booking_settings')
    .select('*')
    .eq('id', 1)
    .single();

  if (error) throw error;

  return data;
}

export async function getAvailableSlots(
  params: AvailabilityParams
): Promise<AvailableSlot[]> {

  const { data, error } = await supabase.rpc(
    'get_available_slots',
    {
      p_professional_id: params.professionalId,
      p_service_id: params.serviceId,
      p_date: params.date,
    }
  );

  if (error) throw error;

  return data ?? [];
}

export async function getBookingCategories():
  Promise<BookingCategory[]> {

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug')
    .eq('active', true)
    .neq('slug', 'bebidas')
    .order('name');

  if (error) throw error;

  return data ?? [];
}

export async function getBookingServices(
  categoryId: string
): Promise<BookingService[]> {

  const { data, error } = await supabase
    .from('services')
    .select(`
      id,
      category_id,
      name,
      description,
      price,
      duration_minutes,
      categories!inner(active, slug)
    `)
    .eq('category_id', categoryId)
    .eq('active', true)
    .eq('categories.active', true)
    .neq('categories.slug', 'bebidas')
    .order('name');

  if (error) throw error;

  return data ?? [];
}

export async function getBookingProfessionals(
  serviceId: string
): Promise<BookingProfessional[]> {

  const { data, error } = await supabase
    .from('professionals')
    .select(`
      id,
      name,
      specialty,
      image_url,
      professional_services!inner(service_id)
    `)
    .eq('active', true)
    .eq('professional_services.service_id', serviceId)
    .order('name');

  if (error) throw error;

  return data ?? [];
}