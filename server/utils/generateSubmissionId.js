const Submission = require('../models/Submission');

/**
 * Generates a unique academic submission ID formatted as CPS-<YEAR>-<ACRONYM>-<SEQ>.
 */
const generateSubmissionId = async (conferenceAcronym = 'CONF') => {
  const year = new Date().getFullYear();
  const cleanAcronym = String(conferenceAcronym)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8) || 'CONF';

  const prefix = `CPS-${year}-${cleanAcronym}-`;
  const existing = await Submission.find({
    submissionId: { $regex: `^${prefix}` },
  })
    .select('submissionId')
    .lean();

  let maxSeq = 0;
  for (const doc of existing) {
    const parts = doc.submissionId.split('-');
    const num = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(num) && num > maxSeq) {
      maxSeq = num;
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}${nextSeq}`;
};

module.exports = generateSubmissionId;
