export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceWithCategory extends Service {
  categories: Category | null;
}

export interface ServiceFormData {
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  active: boolean;
}

export interface CategoryFormData {
  name: string;
  slug: string;
  description: string | null;
  active: boolean;
}