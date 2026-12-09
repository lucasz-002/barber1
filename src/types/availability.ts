export interface AvailableSlot {
  starts_at: string;
  ends_at: string;
}

export interface AvailabilityParams {
  professionalId: string;
  serviceId: string;
  date: string;
}

export interface BookingSettings {
  id: number;
  timezone: string;
  slot_interval_minutes: number;
  max_advance_days: number;
  min_advance_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface BookingCategory {
  id: string;
  name: string;
  slug: string;
}

export interface BookingService {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
}

export interface BookingProfessional {
  id: string;
  name: string;
  specialty: string;
  image_url: string | null;
}