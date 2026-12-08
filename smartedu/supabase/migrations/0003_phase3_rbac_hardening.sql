-- ============================================================================
-- SmartEdu — Migration 0003: Phase 3 RBAC Hardening & Self-Escalation Guards
-- ============================================================================

-- 1. Prevent users from changing their own role, active status, or department
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow superuser / SQL Editor / service_role migrations
  IF current_setting('role', true) IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- On UPDATE: only HOD may change role, is_active, or department_id
  IF TG_OP = 'UPDATE' THEN
    IF NOT public.is_hod() THEN
      IF NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Security violation: users cannot change their own role.';
      END IF;
      IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
        RAISE EXCEPTION 'Security violation: users cannot change their own active status.';
      END IF;
      IF NEW.department_id IS DISTINCT FROM OLD.department_id THEN
        RAISE EXCEPTION 'Security violation: users cannot change their own department.';
      END IF;
    END IF;
  END IF;

  -- On INSERT: block self-registration of privileged roles from client context
  IF TG_OP = 'INSERT' THEN
    IF NEW.role IN ('hod', 'admin') AND NOT public.is_hod() THEN
      RAISE EXCEPTION 'Security violation: only HOD or server-side provisioning can create privileged roles.';
    END IF;
    IF NEW.role = 'faculty' AND NOT public.is_hod_or_admin() THEN
      RAISE EXCEPTION 'Security violation: only HOD or Admin can provision faculty accounts.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 2. Allow authenticated users to update their own display name (role/status protected by trigger)
DROP POLICY IF EXISTS "Users can update own display name" ON public.profiles;
CREATE POLICY "Users can update own display name"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 3. Ensure faculty cannot read other faculty members' notifications
DROP POLICY IF EXISTS "Users read own notifications; HOD reads all" ON public.notifications;
CREATE POLICY "Users read own notifications; HOD reads all"
  ON public.notifications FOR SELECT TO authenticated
  USING (recipient_profile_id = auth.uid() OR public.is_hod());
