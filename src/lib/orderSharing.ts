import { supabase } from "@/integrations/supabase/client";

export async function generateShareToken(sessionId: string): Promise<string | null> {
  // Check if already has a share token
  const { data: existing } = await supabase
    .from('order_sessions')
    .select('share_token')
    .eq('id', sessionId)
    .maybeSingle();

  if (existing?.share_token) {
    return existing.share_token;
  }

  // Generate a random token
  const token = crypto.randomUUID().replace(/-/g, '').slice(0, 12);

  const { error } = await supabase
    .from('order_sessions')
    .update({ share_token: token })
    .eq('id', sessionId);

  if (error) {
    console.error('Failed to generate share token:', error);
    return null;
  }

  return token;
}

export async function removeShareToken(sessionId: string): Promise<boolean> {
  const { error } = await supabase
    .from('order_sessions')
    .update({ share_token: null })
    .eq('id', sessionId);

  if (error) {
    console.error('Failed to remove share token:', error);
    return false;
  }
  return true;
}

export async function getSharedSession(shareToken: string) {
  const { data: session, error: sessionError } = await supabase
    .from('order_sessions')
    .select('*')
    .eq('share_token', shareToken)
    .maybeSingle();

  if (sessionError || !session) {
    return null;
  }

  const { data: customers, error: customersError } = await supabase
    .from('order_customers')
    .select('*')
    .eq('session_id', session.id)
    .order('account', { ascending: true });

  if (customersError) {
    return null;
  }

  return { session, customers: customers || [] };
}

export function getShareUrl(token: string): string {
  return `${window.location.origin}/share/${token}`;
}
