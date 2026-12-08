export interface GradeBand {
  min_percentage: number
  max_percentage: number
  grade_letter: string
  grade_point: number
}

export interface PassCriteria {
  min_total_percentage?: number
  min_internal_percentage?: number
  min_external_percentage?: number
}

export interface GradingConfiguration {
  id?: string
  department_id: string
  scheme: string
  is_verified: boolean
  grade_scale: GradeBand[]
  pass_criteria: PassCriteria
}

export function calculateAttendancePercentage(
  attended: number | null | undefined,
  conducted: number | null | undefined,
): number | null {
  if (attended == null || conducted == null) return null
  if (conducted <= 0) return null
  if (attended < 0 || attended > conducted) return null
  return Number(((attended / conducted) * 100).toFixed(2))
}

export interface SubjectEvaluationInput {
  subjectCode: string
  subjectName: string
  credits: number
  maxTotalMarks: number
  passingMarks: number
  internalMarks: number | null
  assignmentMarks: number | null
  externalMarks: number | null
  totalMarks: number | null
  maxInternalMarks: number
  maxExternalMarks: number
}

export function evaluateSubjectResult(
  item: SubjectEvaluationInput,
  gradingConfig: GradingConfiguration | null,
): { resultStatus: 'pass' | 'fail' | 'pending'; isBacklog: boolean; gradePoint: number | null; gradeLetter: string | null } {
  if (item.totalMarks == null || item.maxTotalMarks <= 0) {
    return { resultStatus: 'pending', isBacklog: false, gradePoint: null, gradeLetter: null }
  }

  if (!gradingConfig || !gradingConfig.is_verified || gradingConfig.grade_scale.length === 0) {
    return { resultStatus: 'pending', isBacklog: false, gradePoint: null, gradeLetter: null }
  }

  const pct = (item.totalMarks / item.maxTotalMarks) * 100
  const criteria = gradingConfig.pass_criteria ?? {}

  let passed = item.totalMarks >= item.passingMarks
  if (criteria.min_total_percentage != null && pct < criteria.min_total_percentage) {
    passed = false
  }
  if (
    criteria.min_internal_percentage != null &&
    item.maxInternalMarks > 0 &&
    item.internalMarks != null &&
    (item.internalMarks / item.maxInternalMarks) * 100 < criteria.min_internal_percentage
  ) {
    passed = false
  }
  if (
    criteria.min_external_percentage != null &&
    item.maxExternalMarks > 0 &&
    item.externalMarks != null &&
    (item.externalMarks / item.maxExternalMarks) * 100 < criteria.min_external_percentage
  ) {
    passed = false
  }

  const band = gradingConfig.grade_scale.find(
    (b) => pct >= b.min_percentage && pct <= b.max_percentage,
  )

  return {
    resultStatus: passed ? 'pass' : 'fail',
    isBacklog: !passed,
    gradePoint: passed ? (band?.grade_point ?? 0) : 0,
    gradeLetter: passed ? (band?.grade_letter ?? null) : 'F',
  }
}

export interface SgpaBreakdownItem {
  subjectCode: string
  credits: number
  percentage: number
  gradeLetter: string | null
  gradePoint: number
  creditPoints: number
}

export function calculateSemesterSgpa(
  items: SubjectEvaluationInput[],
  gradingConfig: GradingConfiguration | null,
): {
  status: 'calculated' | 'pending'
  sgpa: number | null
  totalCredits: number
  earnedCredits: number
  message: string
  breakdown: SgpaBreakdownItem[]
} {
  if (!gradingConfig || !gradingConfig.is_verified || gradingConfig.grade_scale.length === 0) {
    return {
      status: 'pending',
      sgpa: null,
      totalCredits: 0,
      earnedCredits: 0,
      message: 'SGPA calculation pending — grading rules are not configured.',
      breakdown: [],
    }
  }

  const validItems = items.filter((i) => i.totalMarks != null && i.credits > 0 && i.maxTotalMarks > 0)
  if (validItems.length === 0) {
    return {
      status: 'pending',
      sgpa: null,
      totalCredits: 0,
      earnedCredits: 0,
      message: 'SGPA calculation pending — no marks or credits available.',
      breakdown: [],
    }
  }

  let totalCredits = 0
  let earnedCredits = 0
  let weightedPoints = 0
  const breakdown: SgpaBreakdownItem[] = []

  for (const item of validItems) {
    const evalRes = evaluateSubjectResult(item, gradingConfig)
    const gp = evalRes.gradePoint ?? 0
    const cp = Number((item.credits * gp).toFixed(2))
    totalCredits += item.credits
    if (evalRes.resultStatus === 'pass') {
      earnedCredits += item.credits
    }
    weightedPoints += cp

    breakdown.push({
      subjectCode: item.subjectCode,
      credits: item.credits,
      percentage: Number((((item.totalMarks ?? 0) / item.maxTotalMarks) * 100).toFixed(2)),
      gradeLetter: evalRes.gradeLetter,
      gradePoint: gp,
      creditPoints: cp,
    })
  }

  const sgpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : null
  return {
    status: sgpa != null ? 'calculated' : 'pending',
    sgpa,
    totalCredits,
    earnedCredits,
    message: sgpa != null ? 'Calculated using verified grading configuration.' : 'Insufficient credits.',
    breakdown,
  }
}

export interface ApprovedSemesterInput {
  semesterNumber: number
  sgpa: number | null
  creditsRegistered: number
  isApproved: boolean
}

export function calculateCumulativeCgpa(semesters: ApprovedSemesterInput[]): {
  status: 'calculated' | 'unavailable'
  cgpa: number | null
  includedSemesters: number[]
  message: string
} {
  const eligible = semesters.filter(
    (s) => s.isApproved && s.sgpa != null && s.creditsRegistered > 0,
  )

  if (eligible.length === 0) {
    return {
      status: 'unavailable',
      cgpa: null,
      includedSemesters: [],
      message: 'CGPA Not Available — no approved semester records with verified SGPA.',
    }
  }

  let totalCredits = 0
  let totalWeighted = 0
  const includedSemesters: number[] = []

  for (const sem of eligible) {
    totalCredits += sem.creditsRegistered
    totalWeighted += (sem.sgpa ?? 0) * sem.creditsRegistered
    includedSemesters.push(sem.semesterNumber)
  }

  const cgpa = totalCredits > 0 ? Number((totalWeighted / totalCredits).toFixed(2)) : null
  return {
    status: cgpa != null ? 'calculated' : 'unavailable',
    cgpa,
    includedSemesters: includedSemesters.sort((a, b) => a - b),
    message: `Calculated across ${includedSemesters.length} approved semester(s).`,
  }
}
