/*
  # Enable Authentication and Admin Access Control

  1. Changes
    - Update RLS policies to require authentication for admin operations
    - Only authenticated users can create, update, or delete events
    - Public users can still view events and purchase tickets

  2. Security
    - Admin operations now require authentication
    - Ticket purchases remain public (anyone can buy)
    - Event viewing remains public
*/

-- Drop existing policies for events
DROP POLICY IF EXISTS "Authenticated users can insert events" ON events;
DROP POLICY IF EXISTS "Authenticated users can update events" ON events;
DROP POLICY IF EXISTS "Authenticated users can delete events" ON events;

-- Create new restrictive policies for events
CREATE POLICY "Only authenticated users can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Only authenticated users can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Only authenticated users can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Drop and recreate ticket update policy
DROP POLICY IF EXISTS "Authenticated users can update tickets" ON tickets;

CREATE POLICY "Only authenticated users can update tickets"
  ON tickets FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);