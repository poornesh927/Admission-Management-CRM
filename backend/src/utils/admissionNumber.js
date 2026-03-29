const Applicant = require('../models/Applicant');
const Program = require('../models/Program');
const Institution = require('../models/Institution');
const Campus = require('../models/Campus');
const Department = require('../models/Department');

/**
 * Generate admission number in format:
 * INST/YEAR/COURSETYPE/PROGRAMCODE/QUOTATYPE/SEQUENCE
 * Example: EMIT/2026/UG/CSE/KCET/0001
 *
 * Sequence is determined by counting existing confirmed applicants
 * for the same program + quota + academic year, then incrementing.
 */
const generateAdmissionNumber = async (applicantId, session) => {
  const applicant = await Applicant.findById(applicantId).populate({
    path: 'program',
    populate: {
      path: 'department',
      populate: { path: 'campus', populate: { path: 'institution' } },
    },
  });

  if (!applicant) throw new Error('Applicant not found');

  const program = applicant.program;
  const department = program.department;
  const campus = department.campus;
  const institution = campus.institution;

  const year = program.academicYear
    ? program.academicYear.split('-')[0]
    : new Date().getFullYear().toString();

  const instCode = institution.code || 'INST';
  const courseType = program.courseType;
  const programCode = program.code;
  const quotaType = applicant.quotaType;

  // Count existing admission numbers for same program+quota+year prefix
  const prefix = `${instCode}/${year}/${courseType}/${programCode}/${quotaType}/`;
  const regex = new RegExp(`^${prefix.replace(/\//g, '\\/')}\\d{4}$`);

  const count = await Applicant.countDocuments({
    admissionNumber: { $regex: regex },
    _id: { $ne: applicantId },
  }).session(session || null);

  const sequence = String(count + 1).padStart(4, '0');
  return `${prefix}${sequence}`;
};

module.exports = { generateAdmissionNumber };
