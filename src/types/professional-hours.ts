
export interface ProfessionalHours {
  id: string;
  professional_id: string;
  day_of_week: number;
  is_working: boolean;
  start_time: string | null;
  end_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfessionalHoursFormData {
  day_of_week: number;
  is_working: boolean;
  start_time: string | null;
  end_time: string | null;
}
