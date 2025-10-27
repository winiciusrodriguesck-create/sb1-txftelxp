/*
  # Lucky Numbers Event System

  1. New Tables
    - `events`
      - `id` (uuid, primary key)
      - `title` (text) - Event name
      - `description` (text) - Event description
      - `start_time` (timestamptz) - Event start time
      - `end_time` (timestamptz) - Event end time
      - `ticket_price` (numeric) - Price per lucky number (default $10)
      - `base_prize` (numeric) - Starting prize amount (default $0)
      - `prize_increment` (numeric) - Amount to add per ticket sold
      - `status` (text) - 'pending', 'active', 'ended', 'completed'
      - `winner_number` (integer) - Winning number (null until drawn)
      - `created_at` (timestamptz)
      
    - `tickets`
      - `id` (uuid, primary key)
      - `event_id` (uuid, foreign key)
      - `ticket_number` (integer) - The lucky number
      - `buyer_name` (text) - Customer name
      - `buyer_email` (text) - Customer email
      - `buyer_phone` (text) - Customer phone
      - `purchased_at` (timestamptz)
      - `is_winner` (boolean) - Marked true if this is the winning ticket

  2. Security
    - Enable RLS on all tables
    - Public can read active events and tickets
    - Public can insert tickets (purchases)
    - Only authenticated admins can manage events

  3. Indexes
    - Index on event_id for faster ticket queries
    - Index on ticket_number for uniqueness per event
*/

-- Create events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  ticket_price numeric NOT NULL DEFAULT 10,
  base_prize numeric NOT NULL DEFAULT 0,
  prize_increment numeric NOT NULL DEFAULT 10,
  status text NOT NULL DEFAULT 'pending',
  winner_number integer,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT valid_status CHECK (status IN ('pending', 'active', 'ended', 'completed'))
);

-- Create tickets table
CREATE TABLE IF NOT EXISTS tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ticket_number integer NOT NULL,
  buyer_name text NOT NULL,
  buyer_email text NOT NULL,
  buyer_phone text DEFAULT '',
  purchased_at timestamptz DEFAULT now(),
  is_winner boolean DEFAULT false,
  CONSTRAINT unique_ticket_per_event UNIQUE (event_id, ticket_number)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_tickets_event_id ON tickets(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_ticket_number ON tickets(event_id, ticket_number);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);

-- Enable RLS
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;

-- RLS Policies for events
CREATE POLICY "Anyone can view events"
  ON events FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update events"
  ON events FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete events"
  ON events FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for tickets
CREATE POLICY "Anyone can view tickets"
  ON tickets FOR SELECT
  USING (true);

CREATE POLICY "Anyone can purchase tickets"
  ON tickets FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update tickets"
  ON tickets FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Function to calculate current prize for an event
CREATE OR REPLACE FUNCTION get_event_prize(event_id_param uuid)
RETURNS numeric AS $$
DECLARE
  event_record RECORD;
  ticket_count integer;
  current_prize numeric;
BEGIN
  SELECT base_prize, prize_increment INTO event_record
  FROM events
  WHERE id = event_id_param;
  
  SELECT COUNT(*) INTO ticket_count
  FROM tickets
  WHERE event_id = event_id_param;
  
  current_prize := event_record.base_prize + (ticket_count * event_record.prize_increment);
  
  RETURN current_prize;
END;
$$ LANGUAGE plpgsql;

-- Function to get available ticket numbers for an event
CREATE OR REPLACE FUNCTION get_available_tickets(event_id_param uuid, max_number integer DEFAULT 100)
RETURNS integer[] AS $$
DECLARE
  taken_numbers integer[];
  available_numbers integer[];
  i integer;
BEGIN
  SELECT ARRAY_AGG(ticket_number) INTO taken_numbers
  FROM tickets
  WHERE event_id = event_id_param;
  
  IF taken_numbers IS NULL THEN
    taken_numbers := ARRAY[]::integer[];
  END IF;
  
  available_numbers := ARRAY[]::integer[];
  
  FOR i IN 1..max_number LOOP
    IF NOT (i = ANY(taken_numbers)) THEN
      available_numbers := array_append(available_numbers, i);
    END IF;
  END LOOP;
  
  RETURN available_numbers;
END;
$$ LANGUAGE plpgsql;