/**
 * UserRepository
 * Repository Pattern - Data access for User entities
 */
const BaseRepository = require('./BaseRepository');
const User = require('../entities/User');

class UserRepository extends BaseRepository {
  constructor() {
    super('users', User);
  }

  /**
   * Find user by email
   */
  async findByEmail(email) {
    const query = `SELECT * FROM ${this.tableName} WHERE email = ?`;
    const result = await this.db.query(query, [email.toLowerCase()]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return User.fromDatabase(result.rows[0]);
  }

  /**
   * Check if email exists
   */
  async emailExists(email, excludeId = null) {
    let query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE email = ?`;
    const values = [email.toLowerCase()];
    
    if (excludeId) {
      query += ` AND id != ?`;
      values.push(excludeId);
    }
    
    const result = await this.db.query(query, values);
    return parseInt(result.rows[0].count, 10) > 0;
  }

  /**
   * Update user level
   */
  async updateLevel(userId, level, workoutsCompleted) {
    const query = `
      UPDATE ${this.tableName}
      SET current_level = ?, workouts_completed = ?, updated_at = NOW()
      WHERE id = ?
    `;
    
    await this.db.query(query, [level, workoutsCompleted, userId]);
    
    // Fetch the updated row
    const selectQuery = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(selectQuery, [userId]);
    return User.fromDatabase(result.rows[0]);
  }

  /**
   * Increment workouts completed
   */
  async incrementWorkouts(userId) {
    const query = `
      UPDATE ${this.tableName}
      SET workouts_completed = workouts_completed + 1, updated_at = NOW()
      WHERE id = ?
    `;
    
    await this.db.query(query, [userId]);
    
    // Fetch the updated row
    const selectQuery = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(selectQuery, [userId]);
    return User.fromDatabase(result.rows[0]);
  }

  /**
   * Get leaderboard by workouts completed
   */
  async getLeaderboard(limit = 10) {
    const query = `
      SELECT id, name, current_level, workouts_completed
      FROM ${this.tableName}
      ORDER BY workouts_completed DESC
      LIMIT ?
    `;
    
    const result = await this.db.query(query, [limit]);
    return result.rows;
  }
}

module.exports = new UserRepository();

