/**
 * Workout Routes
 */
const express = require('express');
const router = express.Router();
const WorkoutController = require('../controllers/WorkoutController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { validate, schemas } = require('../middlewares/validationMiddleware');

// All routes require authentication
router.use(authMiddleware);

// Workout routes
router.post('/generate', validate(schemas.createWorkout), WorkoutController.generate);
router.get('/preview', WorkoutController.preview);
router.get('/calendar', validate(schemas.calendarQuery, 'query'), WorkoutController.getCalendar);
router.get('/stats', WorkoutController.getStats);
router.get('/', WorkoutController.getAll);
router.get('/:id', WorkoutController.getOne);
router.post('/:id/complete', WorkoutController.complete);
router.put('/:id', validate(schemas.updateWorkout), WorkoutController.update);
router.delete('/:id', WorkoutController.delete);

module.exports = router;

