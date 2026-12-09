export type ScheduleBlockReason =
  | 'vacation'
  | 'day_off'
  | 'holiday'
  | 'personal'
  | 'maintenance'
  | 'closure'
  | 'other';

export interface ScheduleBlock {
  id: string;
  professional_id: string | null;
  title: string;
  reason: ScheduleBlockReason;
  description: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScheduleBlockWithProfessional
  extends ScheduleBlock {
  professionals: {
    id: string;
    name: string;
    specialty: string;
  } | null;
}

export interface ScheduleBlockFormData {
  professional_id: string | null;
  title: string;
  reason: ScheduleBlockReason;
  description: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  active: boolean;
}

export const SCHEDULE_BLOCK_REASONS: {
  value: ScheduleBlockReason;
  label: string;
}[] = [
  {
    value: 'vacation',
    label: 'Férias',
  },
  {
    value: 'day_off',
    label: 'Folga',
  },
  {
    value: 'holiday',
    label: 'Feriado',
  },
  {
    value: 'personal',
    label: 'Compromisso pessoal',
  },
  {
    value: 'maintenance',
    label: 'Manutenção',
  },
  {
    value: 'closure',
    label: 'Fechamento extraordinário',
  },
  {
    value: 'other',
    label: 'Outro motivo',
  },
];