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
    const query = `SELECT * FROM ${this.tableName} WHERE email = $1`;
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
    let query = `SELECT EXISTS(SELECT 1 FROM ${this.tableName} WHERE email = $1`;
    const values = [email.toLowerCase()];
    
    if (excludeId) {
      query += ` AND id != $2`;
      values.push(excludeId);
    }
    
    query += `)`;
    
    const result = await this.db.query(query, values);
    return result.rows[0].exists;
  }

  /**
   * Update user level
   */
  async updateLevel(userId, level, workoutsCompleted) {
    const query = `
      UPDATE ${this.tableName}
      SET current_level = $1, workouts_completed = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await this.db.query(query, [level, workoutsCompleted, userId]);
    return User.fromDatabase(result.rows[0]);
  }

  /**
   * Increment workouts completed
   */
  async incrementWorkouts(userId) {
    const query = `
      UPDATE ${this.tableName}
      SET workouts_completed = workouts_completed + 1, updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    
    const result = await this.db.query(query, [userId]);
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
      LIMIT $1
    `;
    
    const result = await this.db.query(query, [limit]);
    return result.rows;
  }
}

module.exports = new UserRepository();

