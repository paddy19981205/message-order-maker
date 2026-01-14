-- Add status column to order_customers table
ALTER TABLE public.order_customers 
ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';

-- Add comment to explain the statuses
COMMENT ON COLUMN public.order_customers.status IS 'Status values: pending, notified, not_found, issue, skipped';