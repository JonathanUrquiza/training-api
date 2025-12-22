/**
 * Database Seed Script
 * Populates database with initial/test data
 */
require('dotenv').config();
const db = require('../config/database');
const bcrypt = require('bcryptjs');

async function seed() {
  console.log('🌱 Starting database seeding...\n');

  try {
    await db.initialize();

    // Create test user
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // MySQL uses INSERT ... ON DUPLICATE KEY UPDATE instead of ON CONFLICT
    await db.query(`
      INSERT INTO users (email, password, name, current_level, workouts_completed)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE name = VALUES(name)
    `, ['demo@training.com', hashedPassword, 'Demo User', 'Principiante', 0]);

    // Get the user ID
    const userResult = await db.query(
      'SELECT id FROM users WHERE email = ?',
      ['demo@training.com']
    );
    const userId = userResult.rows[0].id;
    console.log('✅ Created demo user (demo@training.com / password123)\n');

    // Create some sample goals
    const goals = [
      { description: 'Hacer 100kg en Press Banca', type: 'weight', target: 100, current: 80 },
      { description: 'Completar 20 entrenamientos', type: 'workouts', target: 20, current: 5 },
      { description: '10 Dominadas seguidas', type: 'reps', target: 10, current: 6 }
    ];

    for (const goal of goals) {
      await db.query(`
        INSERT INTO goals (user_id, description, type, target_value, current_value)
        VALUES (?, ?, ?, ?, ?)
      `, [userId, goal.description, goal.type, goal.target, goal.current]);
    }
    console.log(`✅ Created ${goals.length} sample goals\n`);

    // Create some sample records
    const records = [
      { exercise: 'Press Banca', type: 'weight', value: 80, isPR: true },
      { exercise: 'Press Banca', type: 'weight', value: 75, isPR: false },
      { exercise: 'Sentadilla', type: 'weight', value: 120, isPR: true },
      { exercise: 'Peso Muerto', type: 'weight', value: 140, isPR: true },
      { exercise: 'Dominadas', type: 'reps', value: 8, isPR: true },
      { exercise: '100m Sprint', type: 'time', value: 13.5, isPR: true }
    ];

    for (const record of records) {
      const daysAgo = Math.floor(Math.random() * 30);
      await db.query(`
        INSERT INTO records (user_id, exercise, type, value, is_pr, date)
        VALUES (?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? DAY))
      `, [userId, record.exercise, record.type, record.value, record.isPR, daysAgo]);
    }
    console.log(`✅ Created ${records.length} sample records\n`);

    console.log('🎉 Database seeding completed!');
    console.log('\n📝 Test credentials:');
    console.log('   Email: demo@training.com');
    console.log('   Password: password123\n');

  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  } finally {
    await db.close();
  }
}

// Run if called directly
if (require.main === module) {
  seed();
}

module.exports = seed;

