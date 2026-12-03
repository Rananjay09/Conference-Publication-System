/**
 * Calculates the unweighted mean of the 5 review criteria scores (1..5), rounded to 2 decimals.
 */
const calculateReviewScore = (scores) => {
  if (!scores) return 0;
  const fields = [
    Number(scores.originality),
    Number(scores.technicalQuality),
    Number(scores.relevance),
    Number(scores.clarity),
    Number(scores.presentationQuality),
  ].filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);

  if (fields.length === 0) return 0;
  const total = fields.reduce((acc, val) => acc + val, 0);
  return Number((total / fields.length).toFixed(2));
};

/**
 * Calculates the aggregate average score across submitted reviews for a paper.
 */
const calculateAveragePaperScore = (reviews = []) => {
  const submitted = reviews.filter(
    (r) => r.status === 'submitted' && Number.isFinite(r.overallScore) && r.overallScore > 0
  );
  if (submitted.length === 0) return null;
  const sum = submitted.reduce((acc, r) => acc + r.overallScore, 0);
  return Number((sum / submitted.length).toFixed(2));
};

module.exports = {
  calculateReviewScore,
  calculateAveragePaperScore,
};
