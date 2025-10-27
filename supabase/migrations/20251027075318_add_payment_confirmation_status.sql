/*
  # Add Payment Confirmation Status

  1. Changes
    - Add `payment_confirmed` column to tickets table
    - Defaults to false (pending confirmation)
    - Admin confirms payment manually

  2. Notes
    - Only confirmed tickets participate in the draw
    - Winner selection will check for confirmed payments
*/

-- Add payment confirmation column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tickets' AND column_name = 'payment_confirmed'
  ) THEN
    ALTER TABLE tickets ADD COLUMN payment_confirmed boolean DEFAULT false;
  END IF;
END $$;
