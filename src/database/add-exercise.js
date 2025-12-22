/**
 * Add Single Exercise to Database
 * Utility script to add individual exercises to the database
 */
require('dotenv').config();
const db = require('../config/database');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

/**
 * Question helper
 */
function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

/**
 * Get category ID by code
 */
async function getCategoryId(code) {
  const result = await db.query(
    'SELECT id FROM exercise_categories WHERE code = ?',
    [code]
  );
  return result.rows.length > 0 ? result.rows[0].id : null;
}

/**
 * Get or create subcategory
 */
async function getOrCreateSubcategory(categoryId, code, name) {
  let result = await db.query(
    'SELECT id FROM exercise_subcategories WHERE category_id = ? AND code = ?',
    [categoryId, code]
  );

  if (result.rows.length > 0) {
    return result.rows[0].id;
  }

  // Create new subcategory
  await db.query(
    'INSERT INTO exercise_subcategories (category_id, code, name) VALUES (?, ?, ?)',
    [categoryId, code, name]
  );

  result = await db.query(
    'SELECT id FROM exercise_subcategories WHERE category_id = ? AND code = ?',
    [categoryId, code]
  );

  return result.rows[0].id;
}

/**
 * List available categories
 */
async function listCategories() {
  const result = await db.query(
    'SELECT id, code, name FROM exercise_categories ORDER BY name'
  );
  return result.rows;
}

/**
 * List subcategories for a category
 */
async function listSubcategories(categoryId) {
  const result = await db.query(
    'SELECT id, code, name FROM exercise_subcategories WHERE category_id = ? ORDER BY name',
    [categoryId]
  );
  return result.rows;
}

/**
 * Add exercise
 */
async function addExercise() {
  console.log('🏋️  Add New Exercise to Database\n');
  console.log('='.repeat(50));

  try {
    await db.initialize();

    // List categories
    console.log('\n📋 Available Categories:');
    const categories = await listCategories();
    categories.forEach((cat, index) => {
      console.log(`   ${index + 1}. ${cat.name} (${cat.code})`);
    });

    // Get category
    const categoryChoice = await question('\nSelect category (number or code): ');
    let categoryId, categoryCode;

    if (/^\d+$/.test(categoryChoice.trim())) {
      const index = parseInt(categoryChoice) - 1;
      if (index >= 0 && index < categories.length) {
        categoryId = categories[index].id;
        categoryCode = categories[index].code;
      } else {
        console.log('❌ Invalid category number');
        process.exit(1);
      }
    } else {
      categoryCode = categoryChoice.trim();
      categoryId = await getCategoryId(categoryCode);
      if (!categoryId) {
        console.log(`❌ Category "${categoryCode}" not found`);
        process.exit(1);
      }
    }

    // List subcategories
    console.log('\n📁 Available Subcategories:');
    const subcategories = await listSubcategories(categoryId);
    subcategories.forEach((sub, index) => {
      console.log(`   ${index + 1}. ${sub.name} (${sub.code})`);
    });
    console.log(`   ${subcategories.length + 1}. Create new subcategory`);

    // Get subcategory
    const subcategoryChoice = await question('\nSelect subcategory (number or code, or "new"): ');
    let subcategoryId, subcategoryCode, subcategoryName;

    if (subcategoryChoice.toLowerCase() === 'new' || parseInt(subcategoryChoice) === subcategories.length + 1) {
      subcategoryCode = await question('Enter subcategory code (e.g., "nuevos_ejercicios"): ');
      subcategoryName = await question('Enter subcategory name (e.g., "Nuevos Ejercicios"): ');
      subcategoryId = await getOrCreateSubcategory(categoryId, subcategoryCode, subcategoryName);
      console.log(`✅ Created subcategory: ${subcategoryName}`);
    } else if (/^\d+$/.test(subcategoryChoice.trim())) {
      const index = parseInt(subcategoryChoice) - 1;
      if (index >= 0 && index < subcategories.length) {
        subcategoryId = subcategories[index].id;
        subcategoryCode = subcategories[index].code;
      } else {
        console.log('❌ Invalid subcategory number');
        process.exit(1);
      }
    } else {
      subcategoryCode = subcategoryChoice.trim();
      const subcat = subcategories.find(s => s.code === subcategoryCode);
      if (subcat) {
        subcategoryId = subcat.id;
      } else {
        // Create new subcategory
        subcategoryName = await question('Enter subcategory name: ');
        subcategoryId = await getOrCreateSubcategory(categoryId, subcategoryCode, subcategoryName);
      }
    }

    // Get exercise details
    console.log('\n📝 Exercise Details:');
    const originalId = parseInt(await question('Original ID (from JSON): ')) || 1;
    const nombre = await question('Exercise name: ');
    const grupoMuscular = await question('Muscle group(s): ');
    
    console.log('\nLevel options:');
    console.log('   1. Principiante');
    console.log('   2. Intermedio');
    console.log('   3. Avanzado');
    const levelChoice = await question('Select level (1-3): ');
    const levels = ['Principiante', 'Intermedio', 'Avanzado'];
    const nivel = levels[parseInt(levelChoice) - 1] || 'Principiante';

    // Check for additional metadata
    console.log('\n💡 Additional Metadata (optional):');
    const hasMetadata = await question('Add additional metadata? (y/n): ');
    let metadata = null;

    if (hasMetadata.toLowerCase() === 'y') {
      const metadataFields = {};
      let addMore = true;

      while (addMore) {
        const key = await question('Metadata key (e.g., "duracion_recomendada"): ');
        const value = await question(`Metadata value for "${key}": `);
        metadataFields[key] = value;

        const more = await question('Add another metadata field? (y/n): ');
        addMore = more.toLowerCase() === 'y';
      }

      if (Object.keys(metadataFields).length > 0) {
        metadata = JSON.stringify(metadataFields);
      }
    }

    // Check if exercise already exists
    const existing = await db.query(
      'SELECT id FROM exercises WHERE category_id = ? AND subcategory_id = ? AND original_id = ?',
      [categoryId, subcategoryId, originalId]
    );

    if (existing.rows.length > 0) {
      console.log('\n⚠️  Exercise with this original_id already exists in this subcategory!');
      const overwrite = await question('Do you want to update it? (y/n): ');
      
      if (overwrite.toLowerCase() === 'y') {
        await db.query(
          `UPDATE exercises 
           SET nombre = ?, grupo_muscular = ?, nivel = ?, metadata = ?, updated_at = NOW()
           WHERE id = ?`,
          [nombre, grupoMuscular, nivel, metadata, existing.rows[0].id]
        );
        console.log('✅ Exercise updated successfully!');
      } else {
        console.log('❌ Operation cancelled');
        process.exit(0);
      }
    } else {
      // Insert new exercise
      await db.query(
        `INSERT INTO exercises 
         (category_id, subcategory_id, original_id, nombre, grupo_muscular, nivel, metadata) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [categoryId, subcategoryId, originalId, nombre, grupoMuscular, nivel, metadata]
      );
      console.log('✅ Exercise added successfully!');
    }

    // Show summary
    const result = await db.query(
      `SELECT e.*, ec.name as category_name, es.name as subcategory_name 
       FROM exercises e
       JOIN exercise_categories ec ON e.category_id = ec.id
       JOIN exercise_subcategories es ON e.subcategory_id = es.id
       WHERE e.category_id = ? AND e.subcategory_id = ? AND e.original_id = ?`,
      [categoryId, subcategoryId, originalId]
    );

    if (result.rows.length > 0) {
      const exercise = result.rows[0];
      console.log('\n📊 Exercise Summary:');
      console.log(`   ID: ${exercise.id}`);
      console.log(`   Category: ${exercise.category_name}`);
      console.log(`   Subcategory: ${exercise.subcategory_name}`);
      console.log(`   Name: ${exercise.nombre}`);
      console.log(`   Muscle Group: ${exercise.grupo_muscular}`);
      console.log(`   Level: ${exercise.nivel}`);
      if (exercise.metadata) {
        console.log(`   Metadata: ${exercise.metadata}`);
      }
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    rl.close();
    await db.close();
  }
}

// Run if called directly
if (require.main === module) {
  addExercise();
}

module.exports = addExercise;

