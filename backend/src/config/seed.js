const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config({ path: '../../.env' });

const User = require('../models/User');
const Institution = require('../models/Institution');
const Campus = require('../models/Campus');
const Department = require('../models/Department');
const Program = require('../models/Program');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/edumerge';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Institution.deleteMany({}),
      Campus.deleteMany({}),
      Department.deleteMany({}),
      Program.deleteMany({}),
    ]);
    console.log('Cleared existing data.');

    // Create users
    const passwordHash = await bcrypt.hash('Admin@123', 10);
    const officerHash = await bcrypt.hash('Officer@123', 10);
    const mgmtHash = await bcrypt.hash('Mgmt@123', 10);

    const [admin, officer, management] = await User.insertMany([
      { name: 'Super Admin', email: 'admin@edumerge.com', password: passwordHash, role: 'admin' },
      { name: 'Admission Officer', email: 'officer@edumerge.com', password: officerHash, role: 'officer' },
      { name: 'Management User', email: 'management@edumerge.com', password: mgmtHash, role: 'management' },
    ]);
    console.log('Users created.');

    // Create institution
    const institution = await Institution.create({
      name: 'EduMerge Institute of Technology',
      code: 'EMIT',
      address: '123 Knowledge Park, Bengaluru, Karnataka - 560001',
      createdBy: admin._id,
    });

    // Create campus
    const campus = await Campus.create({
      name: 'Main Campus',
      institution: institution._id,
      createdBy: admin._id,
    });

    // Create departments
    const [csDept, ecDept, meDept] = await Department.insertMany([
      { name: 'Computer Science & Engineering', campus: campus._id, createdBy: admin._id },
      { name: 'Electronics & Communication', campus: campus._id, createdBy: admin._id },
      { name: 'Mechanical Engineering', campus: campus._id, createdBy: admin._id },
    ]);
    console.log('Institution, Campus, Departments created.');

    // Create programs
    await Program.insertMany([
      {
        name: 'B.E. Computer Science & Engineering',
        code: 'CSE',
        department: csDept._id,
        courseType: 'UG',
        entryType: 'Regular',
        admissionMode: 'Both',
        totalIntake: 120,
        academicYear: '2025-26',
        quotas: [
          { quotaType: 'KCET', totalSeats: 60, filledSeats: 0 },
          { quotaType: 'COMEDK', totalSeats: 30, filledSeats: 0 },
          { quotaType: 'Management', totalSeats: 30, filledSeats: 0 },
        ],
        supernumerarySeats: { total: 5, filled: 0 },
      },
      {
        name: 'B.E. Electronics & Communication',
        code: 'ECE',
        department: ecDept._id,
        courseType: 'UG',
        entryType: 'Regular',
        admissionMode: 'Both',
        totalIntake: 60,
        academicYear: '2025-26',
        quotas: [
          { quotaType: 'KCET', totalSeats: 30, filledSeats: 0 },
          { quotaType: 'COMEDK', totalSeats: 15, filledSeats: 0 },
          { quotaType: 'Management', totalSeats: 15, filledSeats: 0 },
        ],
        supernumerarySeats: { total: 3, filled: 0 },
      },
      {
        name: 'M.Tech Computer Science',
        code: 'MTCS',
        department: csDept._id,
        courseType: 'PG',
        entryType: 'Regular',
        admissionMode: 'Government',
        totalIntake: 30,
        academicYear: '2025-26',
        quotas: [
          { quotaType: 'KCET', totalSeats: 15, filledSeats: 0 },
          { quotaType: 'Management', totalSeats: 15, filledSeats: 0 },
        ],
        supernumerarySeats: { total: 2, filled: 0 },
      },
    ]);
    console.log('Programs created.');

    console.log('\n=== SEED COMPLETE ===');
    console.log('Demo users:');
    console.log('  Admin:      admin@edumerge.com      / Admin@123');
    console.log('  Officer:    officer@edumerge.com    / Officer@123');
    console.log('  Management: management@edumerge.com / Mgmt@123');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
