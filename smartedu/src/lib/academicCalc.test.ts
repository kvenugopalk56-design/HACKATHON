import assert from 'node:assert/strict'
import test from 'node:test'
import {
  calculateAttendancePercentage,
  calculateCumulativeCgpa,
  calculateSemesterSgpa,
  evaluateSubjectResult,
  type GradingConfiguration,
} from './academicCalc.ts'

test('calculateAttendancePercentage handles valid, zero, and invalid inputs', () => {
  assert.equal(calculateAttendancePercentage(36, 40), 90)
  assert.equal(calculateAttendancePercentage(0, 0), null)
  assert.equal(calculateAttendancePercentage(45, 40), null)
  assert.equal(calculateAttendancePercentage(-1, 40), null)
})

test('calculateSemesterSgpa returns pending when grading rules are missing or unverified', () => {
  const res = calculateSemesterSgpa(
    [
      {
        subjectCode: 'TEST101',
        subjectName: 'Test Subject',
        credits: 4,
        maxTotalMarks: 100,
        passingMarks: 40,
        maxInternalMarks: 50,
        maxExternalMarks: 50,
        internalMarks: 40,
        assignmentMarks: 0,
        externalMarks: 45,
        totalMarks: 85,
      },
    ],
    null,
  )
  assert.equal(res.status, 'pending')
  assert.equal(res.sgpa, null)
  assert.match(res.message, /SGPA calculation pending/)
})

test('calculateSemesterSgpa and evaluateSubjectResult work with verified grading config', () => {
  const verifiedCfg: GradingConfiguration = {
    department_id: 'dept-1',
    scheme: 'Test Scheme',
    is_verified: true,
    pass_criteria: { min_total_percentage: 40 },
    grade_scale: [
      { min_percentage: 90, max_percentage: 100, grade_letter: 'O', grade_point: 10 },
      { min_percentage: 80, max_percentage: 89.99, grade_letter: 'A+', grade_point: 9 },
      { min_percentage: 40, max_percentage: 79.99, grade_letter: 'B', grade_point: 6 },
    ],
  }

  const sgpaRes = calculateSemesterSgpa(
    [
      {
        subjectCode: 'S1',
        subjectName: 'Sub 1',
        credits: 4,
        maxTotalMarks: 100,
        passingMarks: 40,
        maxInternalMarks: 50,
        maxExternalMarks: 50,
        internalMarks: 45,
        assignmentMarks: 0,
        externalMarks: 45,
        totalMarks: 90,
      },
      {
        subjectCode: 'S2',
        subjectName: 'Sub 2',
        credits: 3,
        maxTotalMarks: 100,
        passingMarks: 40,
        maxInternalMarks: 50,
        maxExternalMarks: 50,
        internalMarks: 15,
        assignmentMarks: 0,
        externalMarks: 15,
        totalMarks: 30,
      },
    ],
    verifiedCfg,
  )

  assert.equal(sgpaRes.status, 'calculated')
  assert.equal(sgpaRes.totalCredits, 7)
  assert.equal(sgpaRes.earnedCredits, 4)
  assert.equal(sgpaRes.sgpa, Number(((4 * 10 + 3 * 0) / 7).toFixed(2)))

  const backlogEval = evaluateSubjectResult(
    {
      subjectCode: 'S2',
      subjectName: 'Sub 2',
      credits: 3,
      maxTotalMarks: 100,
      passingMarks: 40,
      maxInternalMarks: 50,
      maxExternalMarks: 50,
      internalMarks: 15,
      assignmentMarks: 0,
      externalMarks: 15,
      totalMarks: 30,
    },
    verifiedCfg,
  )
  assert.equal(backlogEval.resultStatus, 'fail')
  assert.equal(backlogEval.isBacklog, true)
})

test('calculateCumulativeCgpa ignores unapproved or missing semesters', () => {
  const cgpaRes = calculateCumulativeCgpa([
    { semesterNumber: 1, sgpa: 8.5, creditsRegistered: 20, isApproved: true },
    { semesterNumber: 2, sgpa: 9.0, creditsRegistered: 20, isApproved: false },
    { semesterNumber: 3, sgpa: null, creditsRegistered: 20, isApproved: true },
  ])
  assert.equal(cgpaRes.status, 'calculated')
  assert.equal(cgpaRes.cgpa, 8.5)
  assert.deepEqual(cgpaRes.includedSemesters, [1])

  const emptyCgpa = calculateCumulativeCgpa([
    { semesterNumber: 1, sgpa: 8.5, creditsRegistered: 20, isApproved: false },
  ])
  assert.equal(emptyCgpa.status, 'unavailable')
  assert.equal(emptyCgpa.cgpa, null)
})

test('evaluateSubjectResult returns pending when marks are missing instead of treating as zero', () => {
  const verifiedCfg: GradingConfiguration = {
    department_id: 'dept-1',
    scheme: 'Test Scheme',
    is_verified: true,
    pass_criteria: { min_total_percentage: 40, min_external_percentage: 35 },
    grade_scale: [{ min_percentage: 40, max_percentage: 100, grade_letter: 'P', grade_point: 5 }],
  }

  const missingMarksRes = evaluateSubjectResult(
    {
      subjectCode: 'S3',
      subjectName: 'Sub 3',
      credits: 4,
      maxTotalMarks: 100,
      passingMarks: 40,
      maxInternalMarks: 50,
      maxExternalMarks: 50,
      internalMarks: null,
      assignmentMarks: null,
      externalMarks: null,
      totalMarks: null,
    },
    verifiedCfg,
  )
  assert.equal(missingMarksRes.resultStatus, 'pending')
  assert.equal(missingMarksRes.isBacklog, false)
})
