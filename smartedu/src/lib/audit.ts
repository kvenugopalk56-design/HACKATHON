import { supabase } from '@/lib/supabase'
import type { UserRole } from '@/types/auth'

interface AuditEntry {
  actorProfileId: string
  actorRole: UserRole
  action: string
  entityType: string
  entityId?: string
  previousValues?: Record<string, unknown>
  updatedValues?: Record<string, unknown>
  reason?: string
}

export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  if (!supabase) return
  try {
    await supabase.from('audit_logs').insert({
      actor_profile_id: entry.actorProfileId,
      actor_role: entry.actorRole,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      previous_values: entry.previousValues ?? null,
      updated_values: entry.updatedValues ?? null,
      reason: entry.reason ?? null,
    })
  } catch {
    // Audit logging should not crash primary UI action if network hiccups
  }
}
