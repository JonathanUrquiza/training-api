/**
 * PostgresBridge
 * Bridge Pattern - PostgreSQL implementation
 * 
 * Concrete implementation of the data bridge for PostgreSQL.
 * This allows easy swapping of the database backend without changing service logic.
 */
const IDataBridge = require('./interfaces/IDataBridge');
const db = require('../config/database');

class PostgresBridge extends IDataBridge {
  constructor() {
    super();
    this.db = db;
  }

  getSourceName() {
    return 'PostgreSQL';
  }

  /**
   * Execute a read operation
   */
  async read(operation, params = {}) {
    const { query, values = [] } = this.buildQuery(operation, params);
    const result = await this.db.query(query, values);
    return result.rows;
  }

  /**
   * Execute a write operation (INSERT/UPDATE)
   */
  async write(operation, data) {
    const { query, values } = this.buildWriteQuery(operation, data);
    const result = await this.db.query(query, values);
    return result.rows[0];
  }

  /**
   * Execute a delete operation
   */
  async remove(operation, params) {
    const { table, id, userId } = params;
    
    let query = `DELETE FROM ${table} WHERE id = $1`;
    const values = [id];
    
    if (userId) {
      query += ` AND user_id = $2`;
      values.push(userId);
    }
    
    query += ` RETURNING id`;
    
    const result = await this.db.query(query, values);
    return result.rowCount > 0;
  }

  /**
   * Execute batch operations in a transaction
   */
  async batch(operations) {
    const client = await this.db.getClient();
    const results = [];
    
    try {
      await client.query('BEGIN');
      
      for (const op of operations) {
        const { type, operation, params, data } = op;
        let result;
        
        switch (type) {
          case 'read':
            const readQuery = this.buildQuery(operation, params);
            result = await client.query(readQuery.query, readQuery.values);
            results.push(result.rows);
            break;
            
          case 'write':
            const writeQuery = this.buildWriteQuery(operation, data);
            result = await client.query(writeQuery.query, writeQuery.values);
            results.push(result.rows[0]);
            break;
            
          case 'remove':
            const deleteQuery = `DELETE FROM ${params.table} WHERE id = $1 RETURNING id`;
            result = await client.query(deleteQuery, [params.id]);
            results.push(result.rowCount > 0);
            break;
        }
      }
      
      await client.query('COMMIT');
      return results;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Build SELECT query from operation definition
   */
  buildQuery(operation, params) {
    const { table, select = '*', where = {}, orderBy, limit, offset } = params;
    
    let query = `SELECT ${select} FROM ${table}`;
    const values = [];
    const conditions = [];
    
    Object.entries(where).forEach(([key, value], index) => {
      if (value !== undefined && value !== null) {
        if (typeof value === 'object' && value.operator) {
          conditions.push(`${key} ${value.operator} $${index + 1}`);
          values.push(value.value);
        } else {
          conditions.push(`${key} = $${index + 1}`);
          values.push(value);
        }
      }
    });
    
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }
    
    if (orderBy) {
      query += ` ORDER BY ${orderBy}`;
    }
    
    if (limit) {
      query += ` LIMIT $${values.length + 1}`;
      values.push(limit);
    }
    
    if (offset) {
      query += ` OFFSET $${values.length + 1}`;
      values.push(offset);
    }
    
    return { query, values };
  }

  /**
   * Build INSERT/UPDATE query from operation definition
   */
  buildWriteQuery(operation, data) {
    const { table, values: rowData, id } = data;
    
    if (id) {
      // UPDATE
      const updates = { ...rowData };
      delete updates.id;
      delete updates.created_at;
      updates.updated_at = new Date().toISOString();
      
      const columns = Object.keys(updates);
      const values = Object.values(updates);
      const setClause = columns.map((col, i) => `${col} = $${i + 1}`).join(', ');
      
      const query = `
        UPDATE ${table}
        SET ${setClause}
        WHERE id = $${values.length + 1}
        RETURNING *
      `;
      
      return { query, values: [...values, id] };
    } else {
      // INSERT
      const insertData = { ...rowData };
      delete insertData.id;
      
      const columns = Object.keys(insertData);
      const values = Object.values(insertData);
      const placeholders = columns.map((_, i) => `$${i + 1}`);
      
      const query = `
        INSERT INTO ${table} (${columns.join(', ')})
        VALUES (${placeholders.join(', ')})
        RETURNING *
      `;
      
      return { query, values };
    }
  }

  /**
   * Execute raw query
   */
  async rawQuery(query, values = []) {
    const result = await this.db.query(query, values);
    return result.rows;
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      await this.db.query('SELECT 1');
      return { status: 'healthy', source: this.getSourceName() };
    } catch (error) {
      return { status: 'unhealthy', source: this.getSourceName(), error: error.message };
    }
  }
}

module.exports = new PostgresBridge();

