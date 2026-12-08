-- ============================================================================
-- SmartEdu — Migration 0009: Phase 8 In-App Notifications & Resend Email Logs
-- ============================================================================

-- 1. Extend notifications for rich in-app notifications
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS notification_type text NOT NULL DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS related_record_id uuid,
  ADD COLUMN IF NOT EXISTS related_route text,
  ADD COLUMN IF NOT EXISTS is_read boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON public.notifications(recipient_profile_id, is_read, created_at DESC);

-- 2. email_notifications (tracks Resend email delivery with idempotency)
CREATE TABLE IF NOT EXISTS public.email_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid REFERENCES public.faculty(id) ON DELETE SET NULL,
  recipient_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assignment_id uuid REFERENCES public.faculty_assignments(id) ON DELETE SET NULL,
  recipient_email text NOT NULL,
  email_subject text NOT NULL,
  email_body text NOT NULL,
  email_status text NOT NULL DEFAULT 'Pending'
    CHECK (email_status IN ('Pending', 'Processing', 'Sent', 'Failed')),
  provider_message_id text,
  attempt_count integer NOT NULL DEFAULT 0,
  last_attempt_at timestamptz,
  failure_reason text,
  event_key text NOT NULL UNIQUE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_notifications_status
  ON public.email_notifications(email_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_notifications_assignment
  ON public.email_notifications(assignment_id);

DROP TRIGGER IF EXISTS trg_email_notifications_updated_at ON public.email_notifications;
CREATE TRIGGER trg_email_notifications_updated_at
  BEFORE UPDATE ON public.email_notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. email_delivery_attempts (audit each Resend attempt)
CREATE TABLE IF NOT EXISTS public.email_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_notification_id uuid NOT NULL REFERENCES public.email_notifications(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  status text NOT NULL CHECK (status IN ('Processing', 'Sent', 'Failed')),
  provider_message_id text,
  error_message text,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_attempts_parent
  ON public.email_delivery_attempts(email_notification_id, attempt_number DESC);

-- 4. RLS Policies
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_delivery_attempts ENABLE ROW LEVEL SECURITY;

-- notifications: users can mark only their own notifications as read or delete their own
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE TO authenticated
  USING (recipient_profile_id = auth.uid())
  WITH CHECK (recipient_profile_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE TO authenticated
  USING (recipient_profile_id = auth.uid());

-- email_notifications: HOD reads all; Faculty reads only their own
DROP POLICY IF EXISTS "HOD reads all email_notifications; Faculty reads own" ON public.email_notifications;
CREATE POLICY "HOD reads all email_notifications; Faculty reads own"
  ON public.email_notifications FOR SELECT TO authenticated
  USING (public.is_hod() OR recipient_profile_id = auth.uid());

-- email_delivery_attempts: HOD reads all; Faculty reads own
DROP POLICY IF EXISTS "HOD reads all email_delivery_attempts; Faculty reads own" ON public.email_delivery_attempts;
CREATE POLICY "HOD reads all email_delivery_attempts; Faculty reads own"
  ON public.email_delivery_attempts FOR SELECT TO authenticated
  USING (
    public.is_hod()
    OR EXISTS (
      SELECT 1 FROM public.email_notifications en
      WHERE en.id = email_notification_id
        AND en.recipient_profile_id = auth.uid()
    )
  );
