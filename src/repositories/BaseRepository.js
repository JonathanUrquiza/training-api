/**
 * BaseRepository
 * Repository Pattern - Abstract base class for MySQL repositories
 * 
 * Provides common CRUD operations and query building functionality.
 */
const db = require('../config/database');
const IRepository = require('./interfaces/IRepository');

class BaseRepository extends IRepository {
  constructor(tableName, EntityClass) {
    super();
    this.tableName = tableName;
    this.EntityClass = EntityClass;
    this.db = db;
  }

  /**
   * Find entity by ID
   */
  async findById(id) {
    const query = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.EntityClass.fromDatabase(result.rows[0]);
  }

  /**
   * Find all entities with optional filters and pagination
   */
  async findAll(options = {}) {
    const {
      filters = {},
      orderBy = 'created_at',
      orderDir = 'DESC',
      limit = 100,
      offset = 0
    } = options;

    let query = `SELECT * FROM ${this.tableName}`;
    const values = [];
    const conditions = [];

    // Build WHERE clause from filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        conditions.push(`${key} = ?`);
        values.push(value);
      }
    });

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` ORDER BY ${orderBy} ${orderDir}`;
    query += ` LIMIT ? OFFSET ?`;
    values.push(limit, offset);

    const result = await this.db.query(query, values);
    return result.rows.map(row => this.EntityClass.fromDatabase(row));
  }

  /**
   * Find entities by user ID
   */
  async findByUserId(userId, options = {}) {
    return this.findAll({
      ...options,
      filters: { ...options.filters, user_id: userId }
    });
  }

  /**
   * Create new entity
   */
  async create(entity) {
    const data = entity.toDatabase();
    delete data.id; // Remove id for auto-generation

    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => `?`);

    const query = `
      INSERT INTO ${this.tableName} (${columns.join(', ')})
      VALUES (${placeholders.join(', ')})
    `;

    await this.db.query(query, values);
    
    // Get the inserted row using LAST_INSERT_ID()
    const pool = this.db.getPool();
    const [insertResult] = await pool.execute('SELECT LAST_INSERT_ID() as id');
    const insertId = insertResult[0].id;
    
    const selectQuery = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(selectQuery, [insertId]);
    return this.EntityClass.fromDatabase(result.rows[0]);
  }

  /**
   * Update existing entity
   */
  async update(id, data) {
    // Get current entity to merge data
    const current = await this.findById(id);
    if (!current) {
      throw new Error(`${this.tableName} with id ${id} not found`);
    }

    // Merge and convert to database format
    const updated = { ...current.toDatabase(), ...data, updated_at: new Date().toISOString() };
    delete updated.id;
    delete updated.created_at;

    const columns = Object.keys(updated);
    const values = Object.values(updated);
    const setClause = columns.map(() => `?`).join(', ');
    const setColumns = columns.map(col => `${col} = ?`).join(', ');

    const query = `
      UPDATE ${this.tableName}
      SET ${setColumns}
      WHERE id = ?
    `;

    await this.db.query(query, [...values, id]);
    
    // Fetch the updated row
    const selectQuery = `SELECT * FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(selectQuery, [id]);
    return this.EntityClass.fromDatabase(result.rows[0]);
  }

  /**
   * Delete entity
   */
  async delete(id) {
    const query = `DELETE FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(query, [id]);
    return result.rowCount > 0;
  }

  /**
   * Count entities
   */
  async count(filters = {}) {
    let query = `SELECT COUNT(*) FROM ${this.tableName}`;
    const values = [];
    const conditions = [];

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        conditions.push(`${key} = ?`);
        values.push(value);
      }
    });

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    const result = await this.db.query(query, values);
    return parseInt(result.rows[0].count, 10);
  }

  /**
   * Check if entity exists
   */
  async exists(id) {
    const query = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE id = ?`;
    const result = await this.db.query(query, [id]);
    return parseInt(result.rows[0].count, 10) > 0;
  }

  /**
   * Execute a transaction
   */
  async transaction(callback) {
    const client = await this.db.getClient();
    
    try {
      await client.execute('START TRANSACTION');
      const result = await callback(client);
      await client.execute('COMMIT');
      return result;
    } catch (error) {
      await client.execute('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = BaseRepository;

