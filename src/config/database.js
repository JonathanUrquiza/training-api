/**
 * Database Configuration
 * Singleton Pattern - Single database connection instance
 */
const { Pool } = require('pg');

class DatabaseConfig {
  constructor() {
    if (DatabaseConfig.instance) {
      return DatabaseConfig.instance;
    }
    
    this.pool = null;
    DatabaseConfig.instance = this;
  }

  /**
   * Initialize database connection pool
   */
  initialize() {
    if (this.pool) {
      return this.pool;
    }

    const connectionString = process.env.DATABASE_URL;
    
    this.pool = new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === 'production' 
        ? { rejectUnauthorized: false } 
        : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      process.exit(-1);
    });

    return this.pool;
  }

  /**
   * Get the connection pool
   */
  getPool() {
    if (!this.pool) {
      this.initialize();
    }
    return this.pool;
  }

  /**
   * Execute a query
   */
  async query(text, params) {
    const pool = this.getPool();
    const start = Date.now();
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query', { text: text.substring(0, 50), duration, rows: result.rowCount });
    }
    
    return result;
  }

  /**
   * Get a client for transactions
   */
  async getClient() {
    const pool = this.getPool();
    const client = await pool.connect();
    
    const query = client.query.bind(client);
    const release = client.release.bind(client);
    
    // Set a timeout of 5 seconds, after which we will log this client's last query
    const timeout = setTimeout(() => {
      console.error('A client has been checked out for more than 5 seconds!');
    }, 5000);
    
    client.release = () => {
      clearTimeout(timeout);
      return release();
    };
    
    return client;
  }

  /**
   * Close the pool
   */
  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }
}

// Export singleton instance
module.exports = new DatabaseConfig();

