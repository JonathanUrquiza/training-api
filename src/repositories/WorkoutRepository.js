/**
 * WorkoutRepository
 * Repository Pattern - Data access for Workout entities
 */
const BaseRepository = require('./BaseRepository');
const Workout = require('../entities/Workout');

class WorkoutRepository extends BaseRepository {
  constructor() {
    super('workouts', Workout);
  }

  /**
   * Find workouts by date range
   */
  async findByDateRange(userId, startDate, endDate) {
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = ? AND date >= ? AND date <= ?
      ORDER BY date DESC
    `;
    
    const result = await this.db.query(query, [userId, startDate, endDate]);
    return result.rows.map(row => Workout.fromDatabase(row));
  }

  /**
   * Find workouts by level
   */
  async findByLevel(userId, level, options = {}) {
    return this.findAll({
      ...options,
      filters: { user_id: userId, level }
    });
  }

  /**
   * Get workouts count by level for a user
   */
  async getCountByLevel(userId) {
    const query = `
      SELECT level, COUNT(*) as count
      FROM ${this.tableName}
      WHERE user_id = ? AND completed = true
      GROUP BY level
    `;
    
    const result = await this.db.query(query, [userId]);
    return result.rows.reduce((acc, row) => {
      acc[row.level] = parseInt(row.count, 10);
      return acc;
    }, {});
  }

  /**
   * Get weekly workout stats
   */
  async getWeeklyStats(userId, weeks = 4) {
    const query = `
      SELECT 
        YEARWEEK(date, 1) as week,
        COUNT(*) as count,
        SUM(duration) as total_duration
      FROM ${this.tableName}
      WHERE user_id = ? 
        AND completed = true
        AND date >= DATE_SUB(NOW(), INTERVAL ? WEEK)
      GROUP BY YEARWEEK(date, 1)
      ORDER BY week DESC
    `;
    
    const result = await this.db.query(query, [userId, weeks]);
    return result.rows.map(row => ({
      week: row.week,
      count: parseInt(row.count, 10),
      totalDuration: parseInt(row.total_duration, 10)
    }));
  }

  /**
   * Get monthly calendar data
   */
  async getCalendarData(userId, year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    
    const query = `
      SELECT date, level, completed, duration
      FROM ${this.tableName}
      WHERE user_id = ? AND date >= ? AND date <= ?
      ORDER BY date
    `;
    
    const result = await this.db.query(query, [userId, startDate, endDate]);
    return result.rows;
  }

  /**
   * Get total stats for a user
   */
  async getTotalStats(userId) {
    const query = `
      SELECT 
        COUNT(*) as total_workouts,
        SUM(CASE WHEN completed = true THEN 1 ELSE 0 END) as completed_workouts,
        SUM(CASE WHEN completed = true THEN duration ELSE 0 END) as total_duration,
        AVG(CASE WHEN completed = true THEN duration ELSE NULL END) as avg_duration
      FROM ${this.tableName}
      WHERE user_id = ?
    `;
    
    const result = await this.db.query(query, [userId]);
    const row = result.rows[0];
    
    return {
      totalWorkouts: parseInt(row.total_workouts, 10) || 0,
      completedWorkouts: parseInt(row.completed_workouts, 10) || 0,
      totalDuration: parseInt(row.total_duration, 10) || 0,
      avgDuration: Math.round(parseFloat(row.avg_duration) || 0)
    };
  }

  /**
   * Mark workout as completed
   */
  async markCompleted(workoutId) {
    const query = `
      UPDATE ${this.tableName}
      SET completed = true, updated_at = NOW()
      WHERE id = ?
    `;
    
    await this.db.query(query, [workoutId]);
    
    // Fetch the updated row
    const selectQuery = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(selectQuery, [workoutId]);
    return Workout.fromDatabase(result.rows[0]);
  }
}

module.exports = new WorkoutRepository();

