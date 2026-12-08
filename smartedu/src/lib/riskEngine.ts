export interface CategoryThresholds {
  excellent_min_cgpa: number
  excellent_min_attendance: number
  good_min_cgpa: number
  good_min_attendance: number
  average_min_cgpa: number
  average_min_attendance: number
}

export interface RiskThresholds {
  min_attendance_warning: number
  critical_attendance: number
  low_sgpa_threshold: number
  sgpa_drop_threshold: number
  high_risk_score_min: number
  medium_risk_score_min: number
}

export const DEFAULT_CATEGORY_THRESHOLDS: CategoryThresholds = {
  excellent_min_cgpa: 8.5,
  excellent_min_attendance: 85,
  good_min_cgpa: 7.0,
  good_min_attendance: 75,
  average_min_cgpa: 5.5,
  average_min_attendance: 65,
}

export const DEFAULT_RISK_THRESHOLDS: RiskThresholds = {
  min_attendance_warning: 75,
  critical_attendance: 65,
  low_sgpa_threshold: 6.0,
  sgpa_drop_threshold: 0.75,
  high_risk_score_min: 60,
  medium_risk_score_min: 30,
}

export type PerformanceCategory =
  | 'Excellent'
  | 'Good'
  | 'Average'
  | 'At Risk'
  | 'Insufficient Academic Data'
export type RiskLevel = 'Low Risk' | 'Medium Risk' | 'High Risk'

export interface StudentAnalyticsInput {
  previousSgpa: number | null
  currentSgpa: number | null
  cgpa: number | null
  avgAttendance: number | null
  avgInternalPct: number | null
  avgAssignmentPct: number | null
  backlogCount: number
}

export interface StudentAnalyticsResult {
  performanceCategory: PerformanceCategory
  categoryReasons: string[]
  riskLevel: RiskLevel
  riskScore: number
  riskReasons: string[]
  recommendedIntervention: string
}

export function evaluateStudentAnalytics(
  input: StudentAnalyticsInput,
  catCfg: CategoryThresholds = DEFAULT_CATEGORY_THRESHOLDS,
  riskCfg: RiskThresholds = DEFAULT_RISK_THRESHOLDS,
): StudentAnalyticsResult {
  let score = 0
  const riskReasons: string[] = []
  const categoryReasons: string[] = []

  // 1. Attendance factor
  if (input.avgAttendance != null) {
    if (input.avgAttendance < riskCfg.critical_attendance) {
      score += 30
      riskReasons.push(
        `Critical attendance (${input.avgAttendance}% < ${riskCfg.critical_attendance}%).`,
      )
    } else if (input.avgAttendance < riskCfg.min_attendance_warning) {
      score += 18
      riskReasons.push(
        `Low attendance (${input.avgAttendance}% < ${riskCfg.min_attendance_warning}%).`,
      )
    }
  }

  // 2. Backlog factor
  if (input.backlogCount >= 3) {
    score += 30
    riskReasons.push(`Multiple active backlogs (${input.backlogCount}).`)
  } else if (input.backlogCount > 0) {
    score += 15 * input.backlogCount
    riskReasons.push(`${input.backlogCount} active backlog(s) recorded.`)
  }

  // 3. SGPA / CGPA level factor
  const effectiveGpa = input.cgpa ?? input.currentSgpa ?? input.previousSgpa
  if (effectiveGpa != null && effectiveGpa < riskCfg.low_sgpa_threshold) {
    score += 20
    riskReasons.push(
      `Academic GPA (${effectiveGpa}) is below configured threshold (${riskCfg.low_sgpa_threshold}).`,
    )
  }

  // 4. Semester SGPA trend factor
  if (input.previousSgpa != null && input.currentSgpa != null) {
    const drop = Number((input.previousSgpa - input.currentSgpa).toFixed(2))
    if (drop >= riskCfg.sgpa_drop_threshold) {
      score += 15
      riskReasons.push(
        `Declining SGPA trend: dropped by ${drop} (${input.previousSgpa} → ${input.currentSgpa}).`,
      )
    }
  }

  // 5. Internal & Assignment marks factor
  if (input.avgInternalPct != null && input.avgInternalPct < 50) {
    score += 12
    riskReasons.push(`Low average internal marks (${input.avgInternalPct}%).`)
  }
  if (input.avgAssignmentPct != null && input.avgAssignmentPct < 50) {
    score += 8
    riskReasons.push(`Low average assignment marks (${input.avgAssignmentPct}%).`)
  }

  const boundedScore = Math.min(100, Math.max(0, Math.round(score)))

  let riskLevel: RiskLevel = 'Low Risk'
  if (boundedScore >= riskCfg.high_risk_score_min) {
    riskLevel = 'High Risk'
  } else if (boundedScore >= riskCfg.medium_risk_score_min) {
    riskLevel = 'Medium Risk'
  }

  if (riskReasons.length === 0) {
    riskReasons.push('No major academic risk indicators triggered based on available records.')
  }

  // Institutional Performance Category (configurable, not official VTU classification)
  let performanceCategory: PerformanceCategory = 'Insufficient Academic Data'
  const gpaForCat = effectiveGpa
  const attForCat = input.avgAttendance

  if (gpaForCat == null && attForCat == null && input.backlogCount === 0) {
    performanceCategory = 'Insufficient Academic Data'
    categoryReasons.push(
      'Insufficient Academic Data: No approved GPA, attendance, or backlog records available.',
    )
  } else if (
    gpaForCat != null &&
    attForCat != null &&
    gpaForCat >= catCfg.excellent_min_cgpa &&
    attForCat >= catCfg.excellent_min_attendance &&
    input.backlogCount === 0
  ) {
    performanceCategory = 'Excellent'
    categoryReasons.push(
      `Excellent: The student's approved academic performance (${gpaForCat} ≥ ${catCfg.excellent_min_cgpa}, ${attForCat}% ≥ ${catCfg.excellent_min_attendance}%, 0 backlogs) meets the configured Excellent threshold.`,
    )
  } else if (
    riskLevel === 'High Risk' ||
    input.backlogCount >= 2 ||
    (attForCat != null && attForCat < catCfg.average_min_attendance) ||
    (gpaForCat != null && gpaForCat < catCfg.average_min_cgpa)
  ) {
    performanceCategory = 'At Risk'
    categoryReasons.push(
      'At Risk: Attendance or academic performance falls below the configured threshold.',
      ...riskReasons,
    )
  } else if (
    (gpaForCat == null || gpaForCat >= catCfg.good_min_cgpa) &&
    (attForCat == null || attForCat >= catCfg.good_min_attendance) &&
    input.backlogCount === 0
  ) {
    performanceCategory = 'Good'
    categoryReasons.push('Good: Consistent academic standing and attendance with 0 backlogs.')
  } else {
    performanceCategory = 'Average'
    categoryReasons.push('Average: Meets baseline academic thresholds; monitor attendance and marks.')
  }

  let recommendedIntervention = 'Continue regular academic monitoring.'
  if (riskLevel === 'High Risk') {
    recommendedIntervention =
      'Schedule immediate faculty counselling, remedial classes for weak subjects, and attendance follow-up.'
  } else if (riskLevel === 'Medium Risk') {
    recommendedIntervention =
      'Conduct targeted mentoring check-in and monitor internal assessment progress.'
  }

  return {
    performanceCategory,
    categoryReasons,
    riskLevel,
    riskScore: boundedScore,
    riskReasons,
    recommendedIntervention,
  }
}
