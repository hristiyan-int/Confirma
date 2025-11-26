export interface Booking {
  id: number;
  start_time: string;
  end_time?: string;
  duration?: number;
  user_name: string;
  created_at: string;
}

export interface User {
  id: number;
  username: string;
  name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserFormData {
  username: string;
  name: string;
  email: string;
  password: string;
}

export interface BookingFormData {
  date: string;
  start_time: string;
  end_time: string;
  user_name: string;
}

export type SortOption = 'date_desc' | 'date_asc' | 'time_asc' | 'time_desc' | 'name_asc' | 'name_desc' | 'created_desc' | 'created_asc';

export type ScreenSize = 'sm' | 'md' | 'lg' | 'xl';

export interface DateFilter {
  startDate: string;
  endDate: string;
}

export interface AuditLog {
  id: number;
  action: string;
  entity_type: string;
  entity_id: number | null;
  user_id: number | null;
  user_name: string | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}

export type AuditActionType = 'all' | 'create' | 'update' | 'delete' | 'login' | 'logout';

export type AuditSortOption = 'date_desc' | 'date_asc' | 'action_asc' | 'action_desc' | 'user_asc' | 'user_desc' | 'entity_asc' | 'entity_desc';

export const auditSortOptions = [
  { value: 'date_desc', label: 'Дата ↓ (най-нови)' },
  { value: 'date_asc', label: 'Дата ↑ (най-стари)' },
  { value: 'action_asc', label: 'Действие А → Я' },
  { value: 'action_desc', label: 'Действие Я → А' },
  { value: 'user_asc', label: 'Потребител А → Я' },
  { value: 'user_desc', label: 'Потребител Я → А' },
  { value: 'entity_asc', label: 'Обект А → Я' },
  { value: 'entity_desc', label: 'Обект Я → А' },
] as const;

export const sortOptions = [
  { value: 'date_desc', label: 'Дата ↓ (най-нови)' },
  { value: 'date_asc', label: 'Дата ↑ (най-стари)' },
  { value: 'time_asc', label: 'Час ↑ (рано → късно)' },
  { value: 'time_desc', label: 'Час ↓ (късно → рано)' },
  { value: 'name_asc', label: 'Име А → Я' },
  { value: 'name_desc', label: 'Име Я → А' },
  { value: 'created_desc', label: 'Създадени ↓ (нови)' },
  { value: 'created_asc', label: 'Създадени ↑ (стари)' },
] as const;

export interface ApiKey {
  id: number;
  name: string;
  created_at: string;
  last_used_at: string | null;
  token_preview: string;
}

export interface ApiKeyCreated {
  id: number;
  name: string;
  token: string;
  created_at: string;
}
