/**
 * Database Configuration
 * Singleton Pattern - Single database connection instance
 */
const mysql = require('mysql2/promise');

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
  async initialize() {
    if (this.pool) {
      return this.pool;
    }

    // MySQL connection configuration
    const config = {
      host: process.env.DB_HOST || 'mysql-funkotest.alwaysdata.net',
      database: process.env.DB_NAME || 'funkotest_training',
      user: process.env.DB_USER || 'funkotest',
      password: process.env.DB_PASSWORD || 'rootJonas',
      waitForConnections: true,
      connectionLimit: 20,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
      // Add connection timeout
      connectTimeout: 10000,
      // Add SSL if needed (for remote connections)
      ssl: false
    };
    
    console.log('🔌 Connecting to MySQL database...');
    console.log(`   Host: ${config.host}`);
    console.log(`   Database: ${config.database}`);
    console.log(`   User: ${config.user}`);
    
    this.pool = mysql.createPool(config);

    // Test connection synchronously
    try {
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();
      console.log('✅ MySQL connection established successfully');
      return this.pool;
    } catch (err) {
      console.error('❌ MySQL connection error:', err.message);
      console.error('   Error code:', err.code);
      console.error('   Error details:', err);
      throw new Error(`Failed to connect to MySQL: ${err.message}`);
    }
  }

  /**
   * Get the connection pool
   */
  getPool() {
    if (!this.pool) {
      throw new Error('Database pool not initialized. Call initialize() first.');
    }
    return this.pool;
  }

  /**
   * Execute a query
   */
  async query(text, params) {
    const pool = this.getPool();
    const start = Date.now();
    const [rows, fields] = await pool.execute(text, params);
    const duration = Date.now() - start;
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query', { text: text.substring(0, 50), duration, rows: rows.length });
    }
    
    // Return result in PostgreSQL-like format for compatibility
    return {
      rows: rows,
      rowCount: rows.length,
      fields: fields
    };
  }

  /**
   * Get a connection for transactions
   */
  async getClient() {
    const pool = this.getPool();
    const connection = await pool.getConnection();
    
    // Set a timeout of 5 seconds, after which we will log this connection
    const timeout = setTimeout(() => {
      console.error('A connection has been checked out for more than 5 seconds!');
    }, 5000);
    
    const originalRelease = connection.release.bind(connection);
    connection.release = () => {
      clearTimeout(timeout);
      return originalRelease();
    };
    
    // Add query method compatible with PostgreSQL style
    connection.query = async (text, params) => {
      const [rows, fields] = await connection.execute(text, params);
      return {
        rows: rows,
        rowCount: rows.length,
        fields: fields
      };
    };
    
    return connection;
  }

  /**
   * Close the pool
   */
  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      console.log('✅ MySQL connection pool closed');
    }
  }
}

// Export singleton instance
module.exports = new DatabaseConfig();

