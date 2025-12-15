/**
 * Main Router
 * Aggregates all API routes
 */
const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const workoutRoutes = require('./workoutRoutes');
const goalRoutes = require('./goalRoutes');
const recordRoutes = require('./recordRoutes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/workouts', workoutRoutes);
router.use('/goals', goalRoutes);
router.use('/records', recordRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

