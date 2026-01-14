-- Create table to store order processing sessions
CREATE TABLE public.order_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  date_range TEXT,
  total_customers INTEGER NOT NULL DEFAULT 0,
  total_items INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL DEFAULT 0,
  notified_count INTEGER NOT NULL DEFAULT 0
);

-- Create table to store individual customer orders within each session
CREATE TABLE public.order_customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.order_sessions(id) ON DELETE CASCADE,
  account TEXT NOT NULL,
  date_range TEXT,
  items_count INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  message TEXT,
  is_notified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_order_customers_session_id ON public.order_customers(session_id);

-- Enable RLS (but allow public access for now since no auth)
ALTER TABLE public.order_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_customers ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no auth required)
CREATE POLICY "Allow all operations on order_sessions" 
  ON public.order_sessions 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

CREATE POLICY "Allow all operations on order_customers" 
  ON public.order_customers 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);