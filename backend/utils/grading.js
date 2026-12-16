export const DEFAULT_GRADING_RULES = [
  { grade: 'O', minPercentage: 90, label: 'Outstanding' },
  { grade: 'A+', minPercentage: 80, label: 'Excellent' },
  { grade: 'A', minPercentage: 70, label: 'Very Good' },
  { grade: 'B+', minPercentage: 60, label: 'Good' },
  { grade: 'B', minPercentage: 50, label: 'Above Average' },
  { grade: 'C', minPercentage: 40, label: 'Average' },
  { grade: 'F', minPercentage: 0, label: 'Fail' },
];

/**
 * Computes total marks, percentage, letter grade, and pass/fail status
 * using configurable grading rules and passing marks.
 */
export function computeMarkOutcome({
  internalMarks = 0,
  externalMarks = 0,
  maxInternalMarks = 40,
  maxExternalMarks = 60,
  passingMarks = 40,
  isAbsent = false,
  gradingRules = DEFAULT_GRADING_RULES,
}) {
  const maxMarks = Number(maxInternalMarks) + Number(maxExternalMarks);

  if (isAbsent) {
    return {
      internalMarks: 0,
      externalMarks: 0,
      totalMarks: 0,
      maxMarks,
      percentage: 0,
      grade: 'AB',
      resultStatus: 'ABSENT',
    };
  }

  const internal = Math.max(0, Math.min(Number(internalMarks), Number(maxInternalMarks)));
  const external = Math.max(0, Math.min(Number(externalMarks), Number(maxExternalMarks)));
  const totalMarks = Math.round((internal + external) * 100) / 100;
  const percentage = maxMarks > 0 ? Math.round((totalMarks / maxMarks) * 10000) / 100 : 0;

  const sortedRules = [...(gradingRules || DEFAULT_GRADING_RULES)].sort(
    (a, b) => Number(b.minPercentage) - Number(a.minPercentage)
  );

  const passed = totalMarks >= Number(passingMarks);
  let grade = 'F';
  if (passed) {
    const matched = sortedRules.find((rule) => percentage >= Number(rule.minPercentage));
    grade = matched ? matched.grade : 'C';
  }

  return {
    internalMarks: internal,
    externalMarks: external,
    totalMarks,
    maxMarks,
    percentage,
    grade,
    resultStatus: passed ? 'PASS' : 'FAIL',
  };
}
