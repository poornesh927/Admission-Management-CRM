const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');

dotenv.config();

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/institutions', require('./src/routes/institutions'));
app.use('/api/campuses', require('./src/routes/campuses'));
app.use('/api/departments', require('./src/routes/departments'));
app.use('/api/programs', require('./src/routes/programs'));
app.use('/api/applicants', require('./src/routes/applicants'));
app.use('/api/allocation', require('./src/routes/allocation'));
app.use('/api/dashboard', require('./src/routes/dashboard'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`EduMerge API running on port ${PORT}`);
});

module.exports = app;
