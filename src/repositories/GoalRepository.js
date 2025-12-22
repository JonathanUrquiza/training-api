/**
 * GoalRepository
 * Repository Pattern - Data access for Goal entities
 */
const BaseRepository = require('./BaseRepository');
const Goal = require('../entities/Goal');

class GoalRepository extends BaseRepository {
  constructor() {
    super('goals', Goal);
  }

  /**
   * Find active (not completed) goals
   */
  async findActive(userId) {
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = ? AND completed = false
      ORDER BY deadline IS NULL, deadline ASC, created_at DESC
    `;
    
    const result = await this.db.query(query, [userId]);
    return result.rows.map(row => Goal.fromDatabase(row));
  }

  /**
   * Find completed goals
   */
  async findCompleted(userId, limit = 10) {
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = ? AND completed = true
      ORDER BY updated_at DESC
      LIMIT ?
    `;
    
    const result = await this.db.query(query, [userId, limit]);
    return result.rows.map(row => Goal.fromDatabase(row));
  }

  /**
   * Find overdue goals
   */
  async findOverdue(userId) {
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = $1 
        AND completed = false 
        AND deadline IS NOT NULL 
        AND deadline < NOW()
      ORDER BY deadline ASC
    `;
    
    const result = await this.db.query(query, [userId]);
    return result.rows.map(row => Goal.fromDatabase(row));
  }

  /**
   * Update goal progress
   */
  async updateProgress(goalId, currentValue) {
    // First get the goal to check if completed
    const goal = await this.findById(goalId);
    if (!goal) {
      throw new Error('Goal not found');
    }

    const completed = currentValue >= goal.targetValue;

    const query = `
      UPDATE ${this.tableName}
      SET current_value = ?, completed = ?, updated_at = NOW()
      WHERE id = ?
    `;
    
    await this.db.query(query, [currentValue, completed, goalId]);
    
    // Fetch the updated row
    const selectQuery = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(selectQuery, [goalId]);
    return Goal.fromDatabase(result.rows[0]);
  }

  /**
   * Get goals by type
   */
  async findByType(userId, type) {
    return this.findAll({
      filters: { user_id: userId, type }
    });
  }

  /**
   * Get goal statistics
   */
  async getStats(userId) {
    const query = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN completed = true THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN completed = false AND (deadline IS NULL OR deadline >= NOW()) THEN 1 ELSE 0 END) as active,
        SUM(CASE WHEN completed = false AND deadline < NOW() THEN 1 ELSE 0 END) as overdue
      FROM ${this.tableName}
      WHERE user_id = ?
    `;
    
    const result = await this.db.query(query, [userId]);
    const row = result.rows[0];
    
    return {
      total: parseInt(row.total, 10),
      completed: parseInt(row.completed, 10),
      active: parseInt(row.active, 10),
      overdue: parseInt(row.overdue, 10)
    };
  }
}

module.exports = new GoalRepository();

