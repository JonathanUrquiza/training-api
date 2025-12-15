/**
 * WorkoutController
 * Handles workout HTTP requests
 */
const WorkoutService = require('../services/WorkoutService');
const { asyncHandler } = require('../middlewares/errorMiddleware');

class WorkoutController {
  /**
   * Generate new workout
   * POST /api/workouts/generate
   */
  generate = asyncHandler(async (req, res) => {
    const { duration } = req.body;

    const workout = await WorkoutService.generateWorkout(req.userId, duration);

    res.status(201).json({
      success: true,
      data: { workout: workout.toJSON() }
    });
  });

  /**
   * Preview workout structure
   * GET /api/workouts/preview
   */
  preview = asyncHandler(async (req, res) => {
    const { level, duration } = req.query;

    const preview = WorkoutService.previewWorkout(
      level || req.user.currentLevel,
      parseInt(duration) || 60
    );

    res.json({
      success: true,
      data: { preview }
    });
  });

  /**
   * Get all workouts for user
   * GET /api/workouts
   */
  getAll = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const workouts = await WorkoutService.getUserWorkouts(req.userId, {
      limit: parseInt(limit),
      offset
    });

    res.json({
      success: true,
      data: {
        workouts: workouts.map(w => w.toJSON()),
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      }
    });
  });

  /**
   * Get single workout
   * GET /api/workouts/:id
   */
  getOne = asyncHandler(async (req, res) => {
    const workout = await WorkoutService.getWorkout(req.params.id, req.userId);

    res.json({
      success: true,
      data: { workout: workout.toJSON() }
    });
  });

  /**
   * Complete workout
   * POST /api/workouts/:id/complete
   */
  complete = asyncHandler(async (req, res) => {
    const result = await WorkoutService.completeWorkout(req.params.id, req.userId);

    res.json({
      success: true,
      data: {
        workout: result.workout.toJSON(),
        leveledUp: result.leveledUp,
        newLevel: result.newLevel,
        workoutsToNextLevel: result.workoutsToNextLevel
      }
    });
  });

  /**
   * Update workout notes
   * PUT /api/workouts/:id
   */
  update = asyncHandler(async (req, res) => {
    const { notes } = req.body;

    const workout = await WorkoutService.updateNotes(req.params.id, req.userId, notes);

    res.json({
      success: true,
      data: { workout: workout.toJSON() }
    });
  });

  /**
   * Delete workout
   * DELETE /api/workouts/:id
   */
  delete = asyncHandler(async (req, res) => {
    await WorkoutService.deleteWorkout(req.params.id, req.userId);

    res.json({
      success: true,
      message: 'Workout deleted'
    });
  });

  /**
   * Get calendar data
   * GET /api/workouts/calendar
   */
  getCalendar = asyncHandler(async (req, res) => {
    const { year, month } = req.query;

    const calendar = await WorkoutService.getCalendarData(
      req.userId,
      parseInt(year),
      parseInt(month)
    );

    res.json({
      success: true,
      data: { calendar }
    });
  });

  /**
   * Get statistics
   * GET /api/workouts/stats
   */
  getStats = asyncHandler(async (req, res) => {
    const [totalStats, weeklyStats, levelStats] = await Promise.all([
      WorkoutService.getTotalStats(req.userId),
      WorkoutService.getWeeklyStats(req.userId),
      WorkoutService.getCountByLevel(req.userId)
    ]);

    res.json({
      success: true,
      data: {
        total: totalStats,
        weekly: weeklyStats,
        byLevel: levelStats
      }
    });
  });
}

module.exports = new WorkoutController();

