// Supabase Edge Function: send-assignment-email
// Sends a real faculty assignment email via Resend using server-side secrets.
// Only callable by an authenticated HOD or Admin user.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6.9.16'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const resendFromEmail = Deno.env.get('RESEND_FROM_EMAIL')
    const smtpHost = Deno.env.get('SMTP_HOST')
    const smtpPort = Number(Deno.env.get('SMTP_PORT') || '465')
    const smtpUser = Deno.env.get('SMTP_USER')
    const smtpPass = Deno.env.get('SMTP_PASS')
    const smtpFrom = Deno.env.get('SMTP_FROM') || (smtpUser ? `SmartEdu – RYMEC <${smtpUser}>` : '')

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Supabase server environment variables are missing.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Missing Authorization header.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 1. Independently verify caller identity & role
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user: callerUser },
      error: userError,
    } = await callerClient.auth.getUser()

    if (userError || !callerUser) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Unauthorized caller.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('id, full_name, role, is_active')
      .eq('id', callerUser.id)
      .single()

    if (
      !callerProfile ||
      !callerProfile.is_active ||
      !['hod', 'admin'].includes(callerProfile.role)
    ) {
      return new Response(
        JSON.stringify({
          sent: false,
          error: 'Forbidden: Only HOD or Admin can trigger faculty assignment emails.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const body = await req.json()
    const assignmentId = String(body.assignmentId ?? '').trim()
    const isRetry = Boolean(body.retry)

    if (!assignmentId) {
      return new Response(
        JSON.stringify({ sent: false, error: 'assignmentId is required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 2. Fetch authoritative assignment details from PostgreSQL
    const { data: assignment, error: assignErr } = await adminClient
      .from('faculty_assignments')
      .select(
        `
        id,
        assignment_date,
        faculty:faculty_id(id, profile_id, full_name, official_email),
        subjects:subject_id(subject_code, subject_name, departments:department_id(name)),
        semesters:semester_id(semester_number, label),
        sections:section_id(name),
        academic_years:academic_year_id(year_label),
        assigner:assigned_by(full_name)
      `,
      )
      .eq('id', assignmentId)
      .single()

    if (assignErr || !assignment) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Assignment record not found.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const faculty = assignment.faculty as {
      id: string
      profile_id: string | null
      full_name: string
      official_email: string
    } | null
    const subject = assignment.subjects as {
      subject_code: string
      subject_name: string
      departments: { name: string } | null
    } | null
    const semester = assignment.semesters as { semester_number: number; label: string } | null
    const section = assignment.sections as { name: string } | null
    const academicYear = assignment.academic_years as { year_label: string } | null
    const assigner = assignment.assigner as { full_name: string } | null

    if (!faculty || !EMAIL_REGEX.test(faculty.official_email)) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Invalid or missing faculty official email.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const eventKey = `assignment_${assignmentId}`
    const emailSubject = 'New Teaching Assignment – SmartEdu'
    const hodName = assigner?.full_name || callerProfile.full_name || 'HOD'
    const deptName = subject?.departments?.name || 'Computer Science and Engineering'

    const emailBody = [
      `Hello ${faculty.full_name},`,
      '',
      'You have been assigned a new teaching responsibility.',
      '',
      'Assignment Details:',
      '',
      `Department: ${deptName}`,
      `Academic Year: ${academicYear?.year_label ?? '—'}`,
      `Semester: ${semester?.label ?? `Semester ${semester?.semester_number ?? ''}`}`,
      `Section: ${section?.name ?? '—'}`,
      `Subject: ${subject?.subject_name ?? '—'}`,
      `Subject Code: ${subject?.subject_code ?? '—'}`,
      `Assigned By: ${hodName}`,
      `Assignment Date: ${assignment.assignment_date}`,
      '',
      'Please log in to SmartEdu to view your assignment details.',
      '',
      'Regards,',
      'SmartEdu – RYMEC',
    ].join('\n')

    // 3. Idempotency check
    const { data: existingEmail } = await adminClient
      .from('email_notifications')
      .select('*')
      .eq('event_key', eventKey)
      .maybeSingle()

    if (existingEmail && existingEmail.email_status === 'Sent' && !isRetry) {
      return new Response(
        JSON.stringify({
          sent: true,
          duplicatePrevented: true,
          status: 'Sent',
          providerMessageId: existingEmail.provider_message_id,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Create or update email_notifications row to Processing
    let emailNotifId = existingEmail?.id as string | undefined
    const nextAttempt = Number(existingEmail?.attempt_count ?? 0) + 1

    if (!emailNotifId) {
      const { data: inserted, error: insErr } = await adminClient
        .from('email_notifications')
        .insert({
          faculty_id: faculty.id,
          recipient_profile_id: faculty.profile_id,
          assignment_id: assignmentId,
          recipient_email: faculty.official_email,
          email_subject: emailSubject,
          email_body: emailBody,
          email_status: 'Processing',
          attempt_count: nextAttempt,
          last_attempt_at: new Date().toISOString(),
          event_key: eventKey,
          created_by: callerProfile.id,
        })
        .select('id')
        .single()

      if (insErr || !inserted) {
        return new Response(
          JSON.stringify({ sent: false, error: insErr?.message || 'Failed to log email record.' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      emailNotifId = inserted.id
    } else {
      await adminClient
        .from('email_notifications')
        .update({
          email_status: 'Processing',
          attempt_count: nextAttempt,
          last_attempt_at: new Date().toISOString(),
          failure_reason: null,
        })
        .eq('id', emailNotifId)
    }

    const hasResend = Boolean(resendApiKey && resendFromEmail)
    const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass)

    // 4. Verify email provider secrets (Resend primary, SMTP fallback)
    if (!hasResend && !hasSmtp) {
      const reason =
        'Email provider is not configured: set RESEND_API_KEY + RESEND_FROM_EMAIL (or SMTP_HOST + SMTP_USER + SMTP_PASS) in Supabase Edge Function secrets.'
      await adminClient
        .from('email_notifications')
        .update({ email_status: 'Failed', failure_reason: reason })
        .eq('id', emailNotifId)

      await adminClient.from('email_delivery_attempts').insert({
        email_notification_id: emailNotifId,
        attempt_number: nextAttempt,
        status: 'Failed',
        error_message: reason,
      })

      return new Response(
        JSON.stringify({ sent: false, configured: false, status: 'Failed', error: reason }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 5. Send via Resend (primary) or SMTP (fallback)
    let providerId: string | null = null
    let sendError: string | null = null

    if (hasResend) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFromEmail,
          to: [faculty.official_email],
          subject: emailSubject,
          text: emailBody,
        }),
      })

      const resendJson = await resendRes.json().catch(() => ({}))
      if (resendRes.ok && resendJson?.id) {
        providerId = String(resendJson.id)
      } else {
        sendError = String(
          resendJson?.message || resendJson?.error || `Resend HTTP ${resendRes.status}`,
        )
      }
    } else if (hasSmtp) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        })
        const info = await transporter.sendMail({
          from: smtpFrom,
          to: faculty.official_email,
          subject: emailSubject,
          text: emailBody,
        })
        providerId = info.messageId ? String(info.messageId) : `smtp-${Date.now()}`
      } catch (smtpErr) {
        sendError = smtpErr instanceof Error ? smtpErr.message : 'SMTP send failed.'
      }
    }

    if (sendError || !providerId) {
      const errMsg = sendError || 'Email provider rejected the request.'
      await adminClient
        .from('email_notifications')
        .update({ email_status: 'Failed', failure_reason: errMsg })
        .eq('id', emailNotifId)

      await adminClient.from('email_delivery_attempts').insert({
        email_notification_id: emailNotifId,
        attempt_number: nextAttempt,
        status: 'Failed',
        error_message: errMsg,
      })

      // Notify HOD in-app of email failure
      await adminClient.from('notifications').insert({
        recipient_profile_id: callerProfile.id,
        recipient_email: callerUser.email ?? '',
        assignment_id: assignmentId,
        title: 'Assignment Email Failed',
        subject: 'Assignment Email Failed',
        body: `Email to ${faculty.official_email} failed: ${errMsg}`,
        channel: 'in_app',
        notification_type: 'email_failure',
        related_record_id: emailNotifId,
        related_route: '/email-history',
        status: 'Failed',
      })

      return new Response(
        JSON.stringify({ sent: false, configured: true, status: 'Failed', error: errMsg }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 6. Accepted by provider -> mark Sent
    await adminClient
      .from('email_notifications')
      .update({
        email_status: 'Sent',
        provider_message_id: providerId,
        failure_reason: null,
      })
      .eq('id', emailNotifId)

    await adminClient.from('email_delivery_attempts').insert({
      email_notification_id: emailNotifId,
      attempt_number: nextAttempt,
      status: 'Sent',
      provider_message_id: providerId,
    })

    // Create in-app notification for faculty
    if (faculty.profile_id) {
      await adminClient.from('notifications').insert({
        recipient_profile_id: faculty.profile_id,
        recipient_email: faculty.official_email,
        assignment_id: assignmentId,
        title: 'New Teaching Assignment',
        subject: 'New Teaching Assignment',
        body: `${subject?.subject_code ?? ''} ${subject?.subject_name ?? ''} · ${semester?.label ?? ''} · Section ${section?.name ?? ''}`,
        channel: 'in_app',
        notification_type: 'assignment',
        related_record_id: assignmentId,
        related_route: '/my-assignments',
        status: 'Sent',
      })
    }

    return new Response(
      JSON.stringify({
        sent: true,
        configured: true,
        status: 'Sent',
        providerMessageId: providerId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({
        sent: false,
        error: err instanceof Error ? err.message : 'Unexpected server error.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
