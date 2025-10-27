/*
  # Auto Draw Winners System

  1. Changes
    - Creates pg_cron extension for scheduled tasks
    - Sets up scheduled job to call auto-draw edge function every minute
    - Automatically draws winners when events end

  2. Security
    - Uses pg_cron for reliable scheduling
    - Edge function handles winner selection logic
*/

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a scheduled job that runs every minute to check for completed events
SELECT cron.schedule(
  'auto-draw-winners',
  '* * * * *',
  $$
  SELECT
    net.http_post(
      url := current_setting('app.settings.supabase_url') || '/functions/v1/auto-draw-winners',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body := '{}'::jsonb
    );
  $$
);
