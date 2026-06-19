export interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'user' | 'admin' | 'super_admin';
  // Backend stores avatar as 'profile_picture'
  profile_picture?: string;
  avatar_url?: string; // alias kept for compatibility
}

export interface Category {
  id: string;
  name: string;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'verified' | 'in_progress' | 'resolved' | 'rejected';
  latitude?: number;
  longitude?: number;
  address?: string;
  image_url?: string;
  category_id: string;
  user_id: string;
  created_at: string;
  // Flat fields returned directly by the SQL JOIN query
  full_name?: string;
  category_name?: string;
  // Nested objects (only present in some endpoints)
  user?: User;
  category?: Category;
}

export interface Comment {
  id: string;
  content: string;
  report_id: string;
  user_id: string;
  created_at: string;
  user?: User;
  author_name?: string;
  role?: string;
  author_avatar?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ReportHistory {
  id: string;
  report_id: string;
  old_status: 'pending' | 'verified' | 'in_progress' | 'resolved' | 'rejected';
  new_status: 'pending' | 'verified' | 'in_progress' | 'resolved' | 'rejected';
  full_name?: string;
  created_at: string;
}

export interface CreateReportHistoryDTO {
  report_id: string;
  old_status?: 'pending' | 'verified' | 'in_progress' | 'resolved' | 'rejected' | null;
  new_status: 'pending' | 'verified' | 'in_progress' | 'resolved' | 'rejected';
  changed_by: string;
}
