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

export interface PublicProfessionalCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PublicProfessionalService {
  id: string;
  name: string;
  category: PublicProfessionalCategory;
}

export interface PublicProfessional {
  id: string;
  name: string;
  specialty: string;
  bio: string | null;
  image_url: string | null;
  services: PublicProfessionalService[];
}