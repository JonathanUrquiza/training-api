/**
 * RecordController
 * Handles personal records HTTP requests
 */
const RecordService = require('../services/RecordService');
const { asyncHandler } = require('../middlewares/errorMiddleware');

class RecordController {
  /**
   * Create record
   * POST /api/records
   */
  create = asyncHandler(async (req, res) => {
    const recordData = {
      ...req.body,
      userId: req.userId
    };

    const result = await RecordService.createRecord(recordData);

    res.status(201).json({
      success: true,
      data: {
        record: result.record.toJSON(),
        isPR: result.isPR,
        previousBest: result.previousBest,
        improvement: result.improvement
      }
    });
  });

  /**
   * Get all records
   * GET /api/records
   */
  getAll = asyncHandler(async (req, res) => {
    const { type, orderBy, orderDir } = req.query;

    const records = await RecordService.getUserRecords(req.userId, {
      type,
      orderBy,
      orderDir
    });

    res.json({
      success: true,
      data: { records: records.map(r => r.toJSON()) }
    });
  });

  /**
   * Get all PRs
   * GET /api/records/prs
   */
  getPRs = asyncHandler(async (req, res) => {
    const { type } = req.query;

    const prs = await RecordService.getUserPRs(req.userId, type);

    res.json({
      success: true,
      data: { prs: prs.map(r => r.toJSON()) }
    });
  });

  /**
   * Get single record
   * GET /api/records/:id
   */
  getOne = asyncHandler(async (req, res) => {
    const record = await RecordService.getRecord(req.params.id, req.userId);

    res.json({
      success: true,
      data: { record: record.toJSON() }
    });
  });

  /**
   * Get exercise history
   * GET /api/records/exercise/:exercise
   */
  getExerciseHistory = asyncHandler(async (req, res) => {
    const { exercise } = req.params;
    const { type } = req.query;

    const history = await RecordService.getExerciseHistory(
      req.userId,
      decodeURIComponent(exercise),
      type
    );

    res.json({
      success: true,
      data: {
        history: history.history.map(r => r.toJSON()),
        bestRecord: history.bestRecord?.toJSON(),
        totalEntries: history.totalEntries
      }
    });
  });

  /**
   * Update record
   * PUT /api/records/:id
   */
  update = asyncHandler(async (req, res) => {
    const record = await RecordService.updateRecord(req.params.id, req.userId, req.body);

    res.json({
      success: true,
      data: { record: record.toJSON() }
    });
  });

  /**
   * Delete record
   * DELETE /api/records/:id
   */
  delete = asyncHandler(async (req, res) => {
    await RecordService.deleteRecord(req.params.id, req.userId);

    res.json({
      success: true,
      message: 'Record deleted'
    });
  });

  /**
   * Get unique exercises
   * GET /api/records/exercises
   */
  getExercises = asyncHandler(async (req, res) => {
    const exercises = await RecordService.getUniqueExercises(req.userId);

    res.json({
      success: true,
      data: { exercises }
    });
  });

  /**
   * Get recent PRs
   * GET /api/records/recent-prs
   */
  getRecentPRs = asyncHandler(async (req, res) => {
    const { limit = 5 } = req.query;

    const prs = await RecordService.getRecentPRs(req.userId, parseInt(limit));

    res.json({
      success: true,
      data: { prs: prs.map(r => r.toJSON()) }
    });
  });

  /**
   * Get PR statistics
   * GET /api/records/stats
   */
  getStats = asyncHandler(async (req, res) => {
    const stats = await RecordService.getPRStats(req.userId);

    res.json({
      success: true,
      data: { stats }
    });
  });

  /**
   * Quick add record
   * POST /api/records/quick
   */
  quickAdd = asyncHandler(async (req, res) => {
    const { exercise, type, value, notes } = req.body;

    const result = await RecordService.quickAdd(req.userId, exercise, type, value, notes);

    res.status(201).json({
      success: true,
      data: {
        record: result.record.toJSON(),
        isPR: result.isPR
      }
    });
  });
}

module.exports = new RecordController();

