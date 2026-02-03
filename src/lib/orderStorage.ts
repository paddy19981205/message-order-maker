import { supabase } from "@/integrations/supabase/client";
import { CustomerOrder } from "@/lib/orderParser";

export type CustomerStatus = 'pending' | 'notified' | 'not_found' | 'issue' | 'skipped';

export const STATUS_OPTIONS: { value: CustomerStatus; label: string; color: string }[] = [
  { value: 'pending', label: '待處理', color: 'bg-muted text-muted-foreground' },
  { value: 'notified', label: '已通知', color: 'bg-primary/20 text-primary' },
  { value: 'not_found', label: '找不到用戶', color: 'bg-destructive/20 text-destructive' },
  { value: 'issue', label: '有問題', color: 'bg-orange-500/20 text-orange-600' },
  { value: 'skipped', label: '跳過', color: 'bg-muted text-muted-foreground' },
];

export interface OrderSession {
  id: string;
  created_at: string;
  date_range: string | null;
  total_customers: number;
  total_items: number;
  total_amount: number;
  notified_count: number;
  user_id: string | null;
}

export interface OrderCustomer {
  id: string;
  session_id: string;
  account: string;
  date_range: string | null;
  items_count: number;
  total: number;
  message: string | null;
  is_notified: boolean;
  status: CustomerStatus;
  created_at: string;
  user_id: string | null;
}

async function getCurrentUserId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

export async function saveOrderSession(
  customers: CustomerOrder[],
  dateRange: string
): Promise<string | null> {
  const userId = await getCurrentUserId();
  if (!userId) {
    console.error('User not authenticated');
    return null;
  }

  const totalItems = customers.reduce((sum, c) => sum + c.items.length, 0);
  const totalAmount = customers.reduce((sum, c) => sum + c.total, 0);

  // Create session
  const { data: session, error: sessionError } = await supabase
    .from('order_sessions')
    .insert({
      date_range: dateRange,
      total_customers: customers.length,
      total_items: totalItems,
      total_amount: totalAmount,
      notified_count: 0,
      user_id: userId,
    })
    .select()
    .single();

  if (sessionError || !session) {
    console.error('Failed to create session:', sessionError);
    return null;
  }

  // Create customer records
  const customerRecords = customers.map(c => ({
    session_id: session.id,
    account: c.account,
    date_range: c.dateRange,
    items_count: c.items.length,
    total: c.total,
    message: c.message,
    is_notified: false,
    status: 'pending' as CustomerStatus,
    user_id: userId,
  }));

  const { error: customersError } = await supabase
    .from('order_customers')
    .insert(customerRecords);

  if (customersError) {
    console.error('Failed to create customer records:', customersError);
  }

  return session.id;
}

export async function updateCustomerStatus(
  sessionId: string,
  account: string,
  status: CustomerStatus
): Promise<void> {
  const isNotified = status === 'notified';
  
  const { error } = await supabase
    .from('order_customers')
    .update({ status, is_notified: isNotified })
    .eq('session_id', sessionId)
    .eq('account', account);

  if (error) {
    console.error('Failed to update customer status:', error);
    return;
  }

  // Update session notified count
  const { data: customers } = await supabase
    .from('order_customers')
    .select('status')
    .eq('session_id', sessionId);

  if (customers) {
    const notifiedCount = customers.filter(c => c.status === 'notified').length;
    await supabase
      .from('order_sessions')
      .update({ notified_count: notifiedCount })
      .eq('id', sessionId);
  }
}

export async function getOrderSessions(): Promise<OrderSession[]> {
  const { data, error } = await supabase
    .from('order_sessions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch sessions:', error);
    return [];
  }

  return data || [];
}

export async function getSessionCustomers(sessionId: string): Promise<OrderCustomer[]> {
  const { data, error } = await supabase
    .from('order_customers')
    .select('*')
    .eq('session_id', sessionId)
    .order('account', { ascending: true });

  if (error) {
    console.error('Failed to fetch customers:', error);
    return [];
  }

  return (data || []).map(c => ({
    ...c,
    status: (c.status as CustomerStatus) || 'pending',
  }));
}

export async function deleteOrderSession(sessionId: string): Promise<boolean> {
  const { error } = await supabase
    .from('order_sessions')
    .delete()
    .eq('id', sessionId);

  if (error) {
    console.error('Failed to delete session:', error);
    return false;
  }

  return true;
}
