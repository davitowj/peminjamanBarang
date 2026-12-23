export type UserRole = 'admin' | 'member';
export type ItemCondition = 'baik' | 'rusak_ringan' | 'rusak_berat';
export type LoanStatus = 'pending' | 'approved' | 'rejected' | 'returned';

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Item {
  id: number;
  name: string;
  description: string | null;
  total_qty: number;
  available_qty: number;
  condition: ItemCondition;
}

export interface Stats {
  totalItems: number;
  totalUsers: number;
  totalLoans: number;
}

export interface LoanItem {
  qty: number;
  name: string;
}

export interface Loan {
  id: number;
  user_id: number;
  purpose: string;
  borrow_date: string;
  due_date: string;
  return_date: string | null;
  status: LoanStatus;
  notes: string | null;
  user_name?: string;
  nim_or_id?: string;
  phone?: string;
  items: LoanItem[];
}
