/**
 * MySQLBridge
 * Bridge Pattern - MySQL implementation
 * 
 * Concrete implementation of the data bridge for MySQL.
 * This allows easy swapping of the database backend without changing service logic.
 */
const IDataBridge = require('./interfaces/IDataBridge');
const db = require('../config/database');

class MySQLBridge extends IDataBridge {
  constructor() {
    super();
    this.db = db;
  }

  getSourceName() {
    return 'MySQL';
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
    const writeQueryData = this.buildWriteQuery(operation, data);
    const { query, values } = writeQueryData;
    const { table, id } = data;
    
    const pool = this.db.getPool();
    await pool.execute(query, values);
    
    // For MySQL, we need to fetch the inserted/updated row separately
    if (id) {
      // UPDATE - fetch updated row
      const selectQuery = `SELECT * FROM ${table} WHERE id = ?`;
      const result = await this.db.query(selectQuery, [id]);
      return result.rows[0];
    } else {
      // INSERT - get last insert ID
      const [insertResult] = await pool.execute('SELECT LAST_INSERT_ID() as id');
      const insertId = insertResult[0].id;
      const selectQuery = `SELECT * FROM ${table} WHERE id = ?`;
      const result = await this.db.query(selectQuery, [insertId]);
      return result.rows[0];
    }
  }

  /**
   * Execute a delete operation
   */
  async remove(operation, params) {
    const { table, id, userId } = params;
    
    let query = `DELETE FROM ${table} WHERE id = ?`;
    const values = [id];
    
    if (userId) {
      query += ` AND user_id = ?`;
      values.push(userId);
    }
    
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
      await client.execute('START TRANSACTION');
      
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
            const { query, values } = writeQuery;
            await client.execute(query, values);
            
            // Fetch the inserted/updated row
            if (data.id) {
              const selectQuery = `SELECT * FROM ${data.table} WHERE id = ?`;
              result = await client.query(selectQuery, [data.id]);
              results.push(result.rows[0]);
            } else {
              const [insertResult] = await client.execute('SELECT LAST_INSERT_ID() as id');
              const insertId = insertResult[0].id;
              const selectQuery = `SELECT * FROM ${data.table} WHERE id = ?`;
              result = await client.query(selectQuery, [insertId]);
              results.push(result.rows[0]);
            }
            break;
            
          case 'remove':
            const deleteQuery = `DELETE FROM ${params.table} WHERE id = ?`;
            result = await client.query(deleteQuery, [params.id]);
            results.push(result.rowCount > 0);
            break;
        }
      }
      
      await client.execute('COMMIT');
      return results;
    } catch (error) {
      await client.execute('ROLLBACK');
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
    
    Object.entries(where).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (typeof value === 'object' && value.operator) {
          conditions.push(`${key} ${value.operator} ?`);
          values.push(value.value);
        } else {
          conditions.push(`${key} = ?`);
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
      query += ` LIMIT ?`;
      values.push(limit);
    }
    
    if (offset) {
      query += ` OFFSET ?`;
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
      const setClause = columns.map(() => `?`).join(', ');
      const setColumns = columns.map(col => `${col} = ?`).join(', ');
      
      const query = `
        UPDATE ${table}
        SET ${setColumns}
        WHERE id = ?
      `;
      
      return { query, values: [...values, id] };
    } else {
      // INSERT
      const insertData = { ...rowData };
      delete insertData.id;
      
      const columns = Object.keys(insertData);
      const values = Object.values(insertData);
      const placeholders = columns.map(() => `?`);
      
      const query = `
        INSERT INTO ${table} (${columns.join(', ')})
        VALUES (${placeholders.join(', ')})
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

module.exports = new MySQLBridge();

