-- Add user_id column to order_sessions
ALTER TABLE public.order_sessions 
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id column to order_customers
ALTER TABLE public.order_customers 
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Drop existing permissive policies
DROP POLICY IF EXISTS "Allow all operations on order_sessions" ON public.order_sessions;
DROP POLICY IF EXISTS "Allow all operations on order_customers" ON public.order_customers;

-- Create new RLS policies for order_sessions
CREATE POLICY "Users can view their own sessions"
ON public.order_sessions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sessions"
ON public.order_sessions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
ON public.order_sessions
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
ON public.order_sessions
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Create new RLS policies for order_customers
CREATE POLICY "Users can view their own customers"
ON public.order_customers
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own customers"
ON public.order_customers
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own customers"
ON public.order_customers
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own customers"
ON public.order_customers
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);