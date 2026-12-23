import 'express-session';

export type UserRole = 'admin' | 'member';
export type ItemCondition = 'baik' | 'rusak_ringan' | 'rusak_berat';
export type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  nim_or_id: string;
  phone: string;
  role: UserRole;
  created_at: string;
}

export interface ItemRow {
  id: number;
  name: string;
  description: string | null;
  total_qty: number;
  available_qty: number;
  condition: ItemCondition;
  created_at: string;
}

export interface LoanRow {
  id: number;
  user_id: number;
  purpose: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: LoanStatus;
  notes: string | null;
  created_at: string;
  user_name?: string;
  nim_or_id?: string;
  phone?: string;
}

export interface LoanItemDetail {
  qty: number;
  name: string;
}

declare module 'express-session' {
  interface SessionData {
    user?: SessionUser;
  }
}
