
-- Add share_token column to order_sessions
ALTER TABLE public.order_sessions 
ADD COLUMN share_token text UNIQUE DEFAULT NULL;

-- Create index for fast lookup
CREATE INDEX idx_order_sessions_share_token ON public.order_sessions(share_token) WHERE share_token IS NOT NULL;

-- Allow anonymous users to view shared sessions (via share_token)
CREATE POLICY "Anyone can view shared sessions"
ON public.order_sessions
FOR SELECT
TO anon
USING (share_token IS NOT NULL);

-- Allow anonymous users to view customers of shared sessions
CREATE POLICY "Anyone can view customers of shared sessions"
ON public.order_customers
FOR SELECT
TO anon
USING (
  EXISTS (
    SELECT 1 FROM public.order_sessions 
    WHERE order_sessions.id = order_customers.session_id 
    AND order_sessions.share_token IS NOT NULL
  )
);
