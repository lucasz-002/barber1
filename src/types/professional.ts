export interface Professional {
  id: string;
  profile_id: string | null;
  name: string;
  specialty: string;
  bio: string | null;
  image_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfessionalFormData {
  name: string;
  specialty: string;
  bio: string | null;
  image_url: string | null;
  active: boolean;
}

export interface ProfessionalService {
  professional_id: string;
  service_id: string;
  created_at: string;
}