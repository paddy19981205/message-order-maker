import { supabase } from "@/integrations/supabase/client";
import { CustomerOrder } from "@/lib/orderParser";

export interface OrderSession {
  id: string;
  created_at: string;
  date_range: string | null;
  total_customers: number;
  total_items: number;
  total_amount: number;
  notified_count: number;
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
  created_at: string;
}

export async function saveOrderSession(
  customers: CustomerOrder[],
  dateRange: string
): Promise<string | null> {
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
  }));

  const { error: customersError } = await supabase
    .from('order_customers')
    .insert(customerRecords);

  if (customersError) {
    console.error('Failed to create customer records:', customersError);
  }

  return session.id;
}

export async function updateCustomerNotified(
  sessionId: string,
  account: string,
  isNotified: boolean
): Promise<void> {
  const { error } = await supabase
    .from('order_customers')
    .update({ is_notified: isNotified })
    .eq('session_id', sessionId)
    .eq('account', account);

  if (error) {
    console.error('Failed to update customer notified status:', error);
    return;
  }

  // Update session notified count
  const { data: customers } = await supabase
    .from('order_customers')
    .select('is_notified')
    .eq('session_id', sessionId);

  if (customers) {
    const notifiedCount = customers.filter(c => c.is_notified).length;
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

  return data || [];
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
