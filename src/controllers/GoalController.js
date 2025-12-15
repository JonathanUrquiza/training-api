/**
 * GoalController
 * Handles goal HTTP requests
 */
const GoalService = require('../services/GoalService');
const { asyncHandler } = require('../middlewares/errorMiddleware');

class GoalController {
  /**
   * Create goal
   * POST /api/goals
   */
  create = asyncHandler(async (req, res) => {
    const goalData = {
      ...req.body,
      userId: req.userId
    };

    const goal = await GoalService.createGoal(goalData);

    res.status(201).json({
      success: true,
      data: { goal: goal.toJSON() }
    });
  });

  /**
   * Get all goals
   * GET /api/goals
   */
  getAll = asyncHandler(async (req, res) => {
    const { filter = 'all' } = req.query;

    const goals = await GoalService.getUserGoals(req.userId, filter);

    res.json({
      success: true,
      data: { goals: goals.map(g => g.toJSON()) }
    });
  });

  /**
   * Get single goal
   * GET /api/goals/:id
   */
  getOne = asyncHandler(async (req, res) => {
    const goal = await GoalService.getGoal(req.params.id, req.userId);

    res.json({
      success: true,
      data: { goal: goal.toJSON() }
    });
  });

  /**
   * Update goal
   * PUT /api/goals/:id
   */
  update = asyncHandler(async (req, res) => {
    const goal = await GoalService.updateGoal(req.params.id, req.userId, req.body);

    res.json({
      success: true,
      data: { goal: goal.toJSON() }
    });
  });

  /**
   * Update goal progress
   * PUT /api/goals/:id/progress
   */
  updateProgress = asyncHandler(async (req, res) => {
    const { currentValue } = req.body;

    const result = await GoalService.updateProgress(req.params.id, req.userId, currentValue);

    res.json({
      success: true,
      data: {
        goal: result.goal.toJSON(),
        justCompleted: result.justCompleted
      }
    });
  });

  /**
   * Mark goal as completed
   * POST /api/goals/:id/complete
   */
  complete = asyncHandler(async (req, res) => {
    const goal = await GoalService.markCompleted(req.params.id, req.userId);

    res.json({
      success: true,
      data: { goal: goal.toJSON() }
    });
  });

  /**
   * Delete goal
   * DELETE /api/goals/:id
   */
  delete = asyncHandler(async (req, res) => {
    await GoalService.deleteGoal(req.params.id, req.userId);

    res.json({
      success: true,
      message: 'Goal deleted'
    });
  });

  /**
   * Get goal statistics
   * GET /api/goals/stats
   */
  getStats = asyncHandler(async (req, res) => {
    const stats = await GoalService.getStats(req.userId);

    res.json({
      success: true,
      data: { stats }
    });
  });
}

module.exports = new GoalController();

