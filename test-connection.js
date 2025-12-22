/**
 * Test MySQL Database Connection
 * Simple script to verify database connectivity
 */
require('dotenv').config();
const db = require('./src/config/database');

async function testConnection() {
  console.log('🧪 Testing MySQL database connection...\n');
  
  try {
    // Initialize connection
    await db.initialize();
    console.log('✅ Connection pool initialized\n');
    
    // Test a simple query
    console.log('📊 Testing query execution...');
    const result = await db.query('SELECT 1 as test, DATABASE() as current_db, NOW() as server_time');
    
    console.log('✅ Query executed successfully');
    console.log('\n📋 Results:');
    console.log('   Test value:', result.rows[0].test);
    console.log('   Current database:', result.rows[0].current_db);
    console.log('   Server time:', result.rows[0].server_time);
    
    // Test connection pool
    console.log('\n🔌 Testing connection pool...');
    const pool = db.getPool();
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('✅ Connection pool working correctly');
    
    console.log('\n🎉 All connection tests passed!');
    
  } catch (error) {
    console.error('\n❌ Connection test failed:');
    console.error('   Error:', error.message);
    console.error('   Code:', error.code);
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Tip: Check if MySQL server is running and accessible');
      console.error('   Verify host, port, and firewall settings');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\n💡 Tip: Check username and password');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('\n💡 Tip: Check if database exists');
    }
    process.exit(1);
  } finally {
    await db.close();
    console.log('\n👋 Connection closed');
  }
}

// Run test
testConnection();

