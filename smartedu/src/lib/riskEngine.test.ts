import assert from 'node:assert/strict'
import test from 'node:test'
import { evaluateStudentAnalytics } from './riskEngine.ts'

test('evaluateStudentAnalytics classifies Excellent student with 0 backlogs', () => {
  const res = evaluateStudentAnalytics({
    previousSgpa: 8.8,
    currentSgpa: 9.1,
    cgpa: 8.95,
    avgAttendance: 92,
    avgInternalPct: 88,
    avgAssignmentPct: 90,
    backlogCount: 0,
  })
  assert.equal(res.performanceCategory, 'Excellent')
  assert.equal(res.riskLevel, 'Low Risk')
  assert.equal(res.riskScore, 0)
})

test('evaluateStudentAnalytics identifies High Risk student with low attendance, backlogs, and SGPA drop', () => {
  const res = evaluateStudentAnalytics({
    previousSgpa: 7.2,
    currentSgpa: 5.5,
    cgpa: 6.1,
    avgAttendance: 60,
    avgInternalPct: 42,
    avgAssignmentPct: 45,
    backlogCount: 3,
  })
  assert.equal(res.performanceCategory, 'At Risk')
  assert.equal(res.riskLevel, 'High Risk')
  assert.ok(res.riskScore >= 60)
  assert.ok(res.riskReasons.length >= 3)
})

test('evaluateStudentAnalytics returns Insufficient Academic Data when all metrics are missing', () => {
  const res = evaluateStudentAnalytics({
    previousSgpa: null,
    currentSgpa: null,
    cgpa: null,
    avgAttendance: null,
    avgInternalPct: null,
    avgAssignmentPct: null,
    backlogCount: 0,
  })
  assert.equal(res.performanceCategory, 'Insufficient Academic Data')
  assert.equal(res.riskLevel, 'Low Risk')
})
