const Program = require('../models/Program');

/**
 * Check if a seat is available for a given program + quota.
 * Returns { available: Boolean, quota: Object, remaining: Number }
 */
const checkSeatAvailability = async (programId, quotaType) => {
  const program = await Program.findById(programId);
  if (!program) throw new Error('Program not found');

  const quota = program.quotas.find((q) => q.quotaType === quotaType);
  if (!quota) throw new Error(`Quota type '${quotaType}' not found in program`);

  const remaining = quota.totalSeats - quota.filledSeats;
  return {
    available: remaining > 0,
    quota,
    remaining,
    totalSeats: quota.totalSeats,
    filledSeats: quota.filledSeats,
  };
};

module.exports = { checkSeatAvailability };
