const Program = require('../models/Program');
const Applicant = require('../models/Applicant');

// GET /api/dashboard/summary
const getSummary = async (req, res, next) => {
  try {
    const programs = await Program.find().populate({
      path: 'department',
      populate: { path: 'campus', populate: { path: 'institution', select: 'name code' } },
    });

    let totalIntake = 0;
    let totalFilled = 0;

    const programStats = programs.map((p) => {
      const intake = p.totalIntake;
      const filled = p.quotas.reduce((sum, q) => sum + q.filledSeats, 0);
      const remaining = intake - filled;

      totalIntake += intake;
      totalFilled += filled;

      const quotaBreakdown = {};
      p.quotas.forEach((q) => {
        quotaBreakdown[q.quotaType] = {
          total: q.totalSeats,
          filled: q.filledSeats,
          remaining: q.totalSeats - q.filledSeats,
        };
      });

      return {
        id: p._id,
        name: p.name,
        code: p.code,
        courseType: p.courseType,
        academicYear: p.academicYear,
        department: p.department?.name,
        intake,
        filled,
        remaining,
        quotaBreakdown,
      };
    });

    // Applicant stats
    const [
      totalApplicants,
      pendingDocApplicants,
      pendingFeeApplicants,
      confirmedCount,
      allocatedCount,
    ] = await Promise.all([
      Applicant.countDocuments(),
      Applicant.find({
        admissionStatus: { $in: ['Applied', 'Allocated'] },
        'documents.status': { $in: ['Pending', 'Submitted'] },
      })
        .populate('program', 'name code')
        .select('firstName lastName email program admissionStatus documents')
        .limit(20),
      Applicant.find({ feeStatus: 'Pending', admissionStatus: { $in: ['Applied', 'Allocated'] } })
        .populate('program', 'name code')
        .select('firstName lastName email program admissionStatus feeStatus')
        .limit(20),
      Applicant.countDocuments({ admissionStatus: 'Confirmed' }),
      Applicant.countDocuments({ admissionStatus: 'Allocated' }),
    ]);

    res.json({
      summary: {
        totalIntake,
        totalFilled,
        totalRemaining: totalIntake - totalFilled,
        totalApplicants,
        confirmedCount,
        allocatedCount,
        pendingDocsCount: pendingDocApplicants.length,
        pendingFeeCount: pendingFeeApplicants.length,
      },
      programStats,
      pendingDocApplicants,
      pendingFeeApplicants,
    });
  } catch (err) { next(err); }
};

module.exports = { getSummary };
