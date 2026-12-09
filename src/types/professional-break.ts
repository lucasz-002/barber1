
export interface ProfessionalBreak {
  id: string;
  professional_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface ProfessionalBreakFormData {
  professional_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  description: string;
}

export interface ProfessionalBreakUpdateData {
  start_time: string;
  end_time: string;
  description: string;
}