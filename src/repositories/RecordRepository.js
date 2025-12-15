/**
 * RecordRepository
 * Repository Pattern - Data access for Record (PR) entities
 */
const BaseRepository = require('./BaseRepository');
const Record = require('../entities/Record');

class RecordRepository extends BaseRepository {
  constructor() {
    super('records', Record);
  }

  /**
   * Find best record for an exercise and type
   */
  async findBestRecord(userId, exercise, type) {
    // For time, lower is better; for others, higher is better
    const orderDir = type === 'time' ? 'ASC' : 'DESC';
    
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = $1 
        AND LOWER(exercise) = LOWER($2) 
        AND type = $3
      ORDER BY value ${orderDir}
      LIMIT 1
    `;
    
    const result = await this.db.query(query, [userId, exercise, type]);
    return result.rows.length > 0 ? Record.fromDatabase(result.rows[0]) : null;
  }

  /**
   * Find all records for an exercise (history)
   */
  async findExerciseHistory(userId, exercise, type) {
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = $1 
        AND LOWER(exercise) = LOWER($2) 
        AND type = $3
      ORDER BY date ASC
    `;
    
    const result = await this.db.query(query, [userId, exercise, type]);
    return result.rows.map(row => Record.fromDatabase(row));
  }

  /**
   * Find all PRs (best record for each exercise)
   */
  async findAllPRs(userId, type = null) {
    let query = `
      SELECT DISTINCT ON (LOWER(exercise), type) *
      FROM ${this.tableName}
      WHERE user_id = $1
    `;
    
    const values = [userId];
    
    if (type) {
      query += ` AND type = $2`;
      values.push(type);
    }
    
    // For each exercise/type combo, get the best
    query += `
      ORDER BY LOWER(exercise), type, 
        CASE WHEN type = 'time' THEN value ELSE -value END ASC
    `;
    
    const result = await this.db.query(query, values);
    return result.rows.map(row => Record.fromDatabase(row));
  }

  /**
   * Get unique exercises for a user
   */
  async getUniqueExercises(userId) {
    const query = `
      SELECT DISTINCT exercise
      FROM ${this.tableName}
      WHERE user_id = $1
      ORDER BY exercise
    `;
    
    const result = await this.db.query(query, [userId]);
    return result.rows.map(row => row.exercise);
  }

  /**
   * Check if a value would be a new PR
   */
  async wouldBePR(userId, exercise, type, value) {
    const bestRecord = await this.findBestRecord(userId, exercise, type);
    
    if (!bestRecord) {
      return true;
    }
    
    if (type === 'time') {
      return value < bestRecord.value;
    }
    return value > bestRecord.value;
  }

  /**
   * Create record and mark as PR if applicable
   */
  async createWithPRCheck(recordData) {
    const isPR = await this.wouldBePR(
      recordData.userId,
      recordData.exercise,
      recordData.type,
      recordData.value
    );
    
    const record = new Record({
      ...recordData,
      isPR
    });
    
    return this.create(record);
  }

  /**
   * Get records by type
   */
  async findByType(userId, type) {
    return this.findAll({
      filters: { user_id: userId, type },
      orderBy: 'date'
    });
  }

  /**
   * Get recent PRs
   */
  async getRecentPRs(userId, limit = 5) {
    const query = `
      SELECT * FROM ${this.tableName}
      WHERE user_id = $1 AND is_pr = true
      ORDER BY date DESC
      LIMIT $2
    `;
    
    const result = await this.db.query(query, [userId, limit]);
    return result.rows.map(row => Record.fromDatabase(row));
  }

  /**
   * Get PR statistics
   */
  async getPRStats(userId) {
    const query = `
      SELECT 
        type,
        COUNT(*) as total_records,
        COUNT(*) FILTER (WHERE is_pr = true) as prs
      FROM ${this.tableName}
      WHERE user_id = $1
      GROUP BY type
    `;
    
    const result = await this.db.query(query, [userId]);
    return result.rows.reduce((acc, row) => {
      acc[row.type] = {
        totalRecords: parseInt(row.total_records, 10),
        prs: parseInt(row.prs, 10)
      };
      return acc;
    }, {});
  }
}

module.exports = new RecordRepository();

