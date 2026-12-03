const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const { attachDemoUser } = require('./middleware/demoRoleMiddleware');
const errorHandler = require('./middleware/errorHandler');

const conferenceRoutes = require('./routes/conferenceRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const decisionRoutes = require('./routes/decisionRoutes');
const collaborationRoutes = require('./routes/collaborationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Serve uploaded PDF manuscripts
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Conference Publication System API',
    timestamp: new Date().toISOString(),
  });
});

// Attach active demo user/role from headers
app.use('/api', attachDemoUser);

// REST API routes
app.use('/api/conferences', conferenceRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/decisions', decisionRoutes);
app.use('/api', collaborationRoutes);
app.use('/api', adminRoutes);

// 404 handler for unknown API endpoints
app.use('/api/*', (_req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found.' });
});

app.use(errorHandler);

module.exports = app;
