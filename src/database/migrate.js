/**
 * Database Migration Script
 * Creates all necessary tables for the application
 */
require('dotenv').config();
const db = require('../config/database');

const migrations = [
  // Users table
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    current_level VARCHAR(20) DEFAULT 'Principiante',
    workouts_completed INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,

  // Workouts table
  `CREATE TABLE IF NOT EXISTS workouts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date TIMESTAMP NOT NULL,
    level VARCHAR(20) NOT NULL,
    duration INT NOT NULL,
    exercises JSON DEFAULT ('[]'),
    completed BOOLEAN DEFAULT FALSE,
    notes TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,

  // Goals table
  `CREATE TABLE IF NOT EXISTS goals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    description VARCHAR(200) NOT NULL,
    type VARCHAR(20) NOT NULL,
    target_value DECIMAL(10, 2) NOT NULL,
    current_value DECIMAL(10, 2) DEFAULT 0,
    deadline TIMESTAMP NULL,
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,

  // Records (PRs) table
  `CREATE TABLE IF NOT EXISTS records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    exercise VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL,
    value DECIMAL(10, 2) NOT NULL,
    notes VARCHAR(200) DEFAULT '',
    is_pr BOOLEAN DEFAULT FALSE,
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,

  // Exercise Categories table
  `CREATE TABLE IF NOT EXISTS exercise_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,

  // Exercise Subcategories table
  `CREATE TABLE IF NOT EXISTS exercise_subcategories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(200) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES exercise_categories(id) ON DELETE CASCADE,
    UNIQUE KEY unique_subcategory (category_id, code)
  )`,

  // Exercises table
  `CREATE TABLE IF NOT EXISTS exercises (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    subcategory_id INT NULL,
    original_id INT NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    grupo_muscular VARCHAR(255) NOT NULL,
    nivel ENUM('Principiante', 'Intermedio', 'Avanzado') NOT NULL,
    metadata JSON NULL,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES exercise_categories(id) ON DELETE CASCADE,
    FOREIGN KEY (subcategory_id) REFERENCES exercise_subcategories(id) ON DELETE SET NULL,
    INDEX idx_category_level (category_id, nivel),
    INDEX idx_grupo_muscular (grupo_muscular(100)),
    INDEX idx_nombre (nombre)
  )`,

  // WODs (Workout of the Day) table - for complete CrossFit WODs
  `CREATE TABLE IF NOT EXISTS wods (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    subcategory_code VARCHAR(100) NULL,
    nombre VARCHAR(200) NOT NULL,
    tipo VARCHAR(50) NULL,
    descripcion TEXT NULL,
    nivel ENUM('Principiante', 'Intermedio', 'Avanzado') NULL,
    total_rondas INT NULL,
    descanso_entre_rondas VARCHAR(100) NULL,
    en_honor_a VARCHAR(200) NULL,
    ejercicios JSON NOT NULL,
    metadata JSON NULL,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES exercise_categories(id) ON DELETE CASCADE,
    INDEX idx_category_nivel (category_id, nivel),
    INDEX idx_nombre (nombre),
    INDEX idx_tipo (tipo)
  )`,

  // Indexes (MySQL doesn't support IF NOT EXISTS for indexes, so we check first)
  `CREATE INDEX idx_workouts_user_id ON workouts(user_id)`,
  `CREATE INDEX idx_workouts_date ON workouts(date)`,
  `CREATE INDEX idx_workouts_user_date ON workouts(user_id, date)`,
  `CREATE INDEX idx_goals_user_id ON goals(user_id)`,
  `CREATE INDEX idx_goals_completed ON goals(completed)`,
  `CREATE INDEX idx_records_user_id ON records(user_id)`,
  `CREATE INDEX idx_records_exercise ON records(exercise)`,
  `CREATE INDEX idx_records_user_exercise ON records(user_id, exercise, type)`
];

async function migrate() {
  console.log('🚀 Starting database migration...\n');

  try {
    await db.initialize();
    const pool = db.getPool();

    for (let i = 0; i < migrations.length; i++) {
      const migration = migrations[i];
      const preview = migration.substring(0, 50).replace(/\n/g, ' ');
      
      console.log(`Running migration ${i + 1}/${migrations.length}: ${preview}...`);
      
      // For indexes, check if they exist first (MySQL doesn't support IF NOT EXISTS)
      if (migration.includes('CREATE INDEX')) {
        const indexMatch = migration.match(/CREATE INDEX (\w+) ON (\w+)\(([^)]+)\)/);
        if (indexMatch) {
          const [, indexName, tableName] = indexMatch;
          try {
            // Check if index exists
            const [existingIndexes] = await pool.execute(
              `SELECT COUNT(*) as count FROM information_schema.statistics 
               WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?`,
              [tableName, indexName]
            );
            
            if (existingIndexes[0].count === 0) {
              await db.query(migration);
              console.log('✅ Index created\n');
            } else {
              console.log('⏭️  Index already exists, skipping\n');
            }
          } catch (err) {
            // If check fails, try to create anyway
            await db.query(migration);
            console.log('✅ Done\n');
          }
        } else {
          await db.query(migration);
          console.log('✅ Done\n');
        }
      } else {
        await db.query(migration);
        console.log('✅ Done\n');
      }
    }

    console.log('🎉 All migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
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

