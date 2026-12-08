// Supabase Edge Function: create-faculty-account
// Securely provisions a faculty user in Supabase Auth + profiles + faculty tables.
// Only callable by an authenticated HOD or Admin user.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Server environment variables are not configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Verify caller identity & role using anon client + caller JWT
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user: callerUser },
      error: userError,
    } = await callerClient.auth.getUser()

    if (userError || !callerUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized caller.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role, is_active')
      .eq('id', callerUser.id)
      .single()

    if (!callerProfile || !callerProfile.is_active || !['hod', 'admin'].includes(callerProfile.role)) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Only HOD or Admin can provision faculty accounts.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const body = await req.json()
    const fullName = String(body.fullName ?? '').trim()
    const officialEmail = String(body.officialEmail ?? '').trim().toLowerCase()
    const facultyCode = String(body.facultyCode ?? '').trim().toUpperCase()
    const designation = String(body.designation ?? '').trim()
    const departmentId = String(body.departmentId ?? '').trim()
    const temporaryPassword = body.temporaryPassword ? String(body.temporaryPassword) : ''

    if (!fullName || !officialEmail || !facultyCode || !designation || !departmentId) {
      return new Response(JSON.stringify({ error: 'Missing required faculty fields.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let createdUserId: string | null = null

    if (temporaryPassword.length >= 8) {
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: officialEmail,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      })
      if (createErr || !created.user) {
        return new Response(
          JSON.stringify({ error: createErr?.message || 'Failed to create Auth user.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      createdUserId = created.user.id
    } else {
      const { data: invited, error: inviteErr } =
        await adminClient.auth.admin.inviteUserByEmail(officialEmail, {
          data: { full_name: fullName },
        })
      if (inviteErr || !invited.user) {
        return new Response(
          JSON.stringify({ error: inviteErr?.message || 'Failed to invite Auth user.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      createdUserId = invited.user.id
    }

    // Create profile with fixed 'faculty' role
    const { error: profileErr } = await adminClient.from('profiles').insert({
      id: createdUserId,
      email: officialEmail,
      full_name: fullName,
      role: 'faculty',
      department_id: departmentId,
      is_active: true,
    })

    if (profileErr) {
      await adminClient.auth.admin.deleteUser(createdUserId)
      return new Response(JSON.stringify({ error: profileErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Create faculty record
    const { data: facultyRow, error: facultyErr } = await adminClient
      .from('faculty')
      .insert({
        profile_id: createdUserId,
        faculty_code: facultyCode,
        full_name: fullName,
        official_email: officialEmail,
        department_id: departmentId,
        designation,
        account_status: 'active',
      })
      .select()
      .single()

    if (facultyErr) {
      await adminClient.from('profiles').delete().eq('id', createdUserId)
      await adminClient.auth.admin.deleteUser(createdUserId)
      return new Response(JSON.stringify({ error: facultyErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Write audit log
    await adminClient.from('audit_logs').insert({
      actor_profile_id: callerUser.id,
      actor_role: callerProfile.role,
      action: 'FACULTY_CREATED',
      entity_type: 'faculty',
      entity_id: facultyRow.id,
      updated_values: { faculty_code: facultyCode, official_email: officialEmail, designation },
    })

    return new Response(JSON.stringify({ faculty: facultyRow }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
