/**
 * Database Migration Script
 * Creates all necessary tables for the application
 */
require('dotenv').config();
const db = require('../config/database');

const migrations = [
  // Users table
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    current_level VARCHAR(20) DEFAULT 'Principiante',
    workouts_completed INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Workouts table
  `CREATE TABLE IF NOT EXISTS workouts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    date TIMESTAMP WITH TIME ZONE NOT NULL,
    level VARCHAR(20) NOT NULL,
    duration INTEGER NOT NULL,
    exercises JSONB DEFAULT '[]',
    completed BOOLEAN DEFAULT FALSE,
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Goals table
  `CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    description VARCHAR(200) NOT NULL,
    type VARCHAR(20) NOT NULL,
    target_value NUMERIC(10, 2) NOT NULL,
    current_value NUMERIC(10, 2) DEFAULT 0,
    deadline TIMESTAMP WITH TIME ZONE,
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Records (PRs) table
  `CREATE TABLE IF NOT EXISTS records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    exercise VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL,
    value NUMERIC(10, 2) NOT NULL,
    notes VARCHAR(200) DEFAULT '',
    is_pr BOOLEAN DEFAULT FALSE,
    date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Indexes
  `CREATE INDEX IF NOT EXISTS idx_workouts_user_id ON workouts(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date)`,
  `CREATE INDEX IF NOT EXISTS idx_workouts_user_date ON workouts(user_id, date)`,
  `CREATE INDEX IF NOT EXISTS idx_goals_user_id ON goals(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_goals_completed ON goals(completed)`,
  `CREATE INDEX IF NOT EXISTS idx_records_user_id ON records(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_records_exercise ON records(exercise)`,
  `CREATE INDEX IF NOT EXISTS idx_records_user_exercise ON records(user_id, exercise, type)`
];

async function migrate() {
  console.log('🚀 Starting database migration...\n');

  try {
    db.initialize();

    for (let i = 0; i < migrations.length; i++) {
      const migration = migrations[i];
      const preview = migration.substring(0, 50).replace(/\n/g, ' ');
      
      console.log(`Running migration ${i + 1}/${migrations.length}: ${preview}...`);
      await db.query(migration);
      console.log('✅ Done\n');
    }

    console.log('🎉 All migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await db.close();
  }
}

// Run if called directly
if (require.main === module) {
  migrate();
}

module.exports = migrate;

