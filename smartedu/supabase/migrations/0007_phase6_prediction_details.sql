-- ============================================================================
-- SmartEdu — Migration 0007: Phase 6 Prediction Date & Calculation Details
-- ============================================================================

ALTER TABLE public.performance_predictions
  ADD COLUMN IF NOT EXISTS prediction_date timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS calculation_details jsonb NOT NULL DEFAULT '{}'::jsonb;
