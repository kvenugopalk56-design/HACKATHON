-- ============================================================================
-- SmartEdu — Migration 0010: Phase 9 Isolated Demo Data RLS for Admin
-- ============================================================================

-- Allow Admin to manage ONLY isolated demo rows (is_demo = true) without
-- granting access to modify or delete real academic records (is_demo = false).

DROP POLICY IF EXISTS "Admin can manage demo student_academic_records" ON public.student_academic_records;
CREATE POLICY "Admin can manage demo student_academic_records"
  ON public.student_academic_records FOR ALL TO authenticated
  USING (public.is_hod_or_admin() AND is_demo = true)
  WITH CHECK (public.is_hod_or_admin() AND is_demo = true);

DROP POLICY IF EXISTS "Admin can manage demo student_subject_records" ON public.student_subject_records;
CREATE POLICY "Admin can manage demo student_subject_records"
  ON public.student_subject_records FOR ALL TO authenticated
  USING (public.is_hod_or_admin() AND is_demo = true)
  WITH CHECK (public.is_hod_or_admin() AND is_demo = true);

DROP POLICY IF EXISTS "Admin can manage demo performance_predictions" ON public.performance_predictions;
CREATE POLICY "Admin can manage demo performance_predictions"
  ON public.performance_predictions FOR ALL TO authenticated
  USING (public.is_hod_or_admin() AND is_demo = true)
  WITH CHECK (public.is_hod_or_admin() AND is_demo = true);
