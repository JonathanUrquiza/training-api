/**
 * Import Exercises from JSON files to Database
 * Reads exercise data from JSON files and imports them into MySQL
 */
require('dotenv').config();
const db = require('../config/database');
const fs = require('fs');
const path = require('path');

// Category definitions
const categories = {
  warmup: {
    code: 'warmup',
    name: 'Calentamiento',
    description: 'Ejercicios de entrada en calor y movilidad'
  },
  calistenia: {
    code: 'calistenia',
    name: 'Calistenia',
    description: 'Ejercicios de peso corporal'
  },
  gimnastic: {
    code: 'gimnastic',
    name: 'Gimnástico',
    description: 'Ejercicios gimnásticos avanzados'
  },
  oly: {
    code: 'oly',
    name: 'Levantamiento Olímpico',
    description: 'Movimientos de halterofilia olímpica'
  },
  musculacion: {
    code: 'musculacion',
    name: 'Musculación',
    description: 'Ejercicios con pesas y máquinas'
  },
  cardio: {
    code: 'cardio',
    name: 'Cardio',
    description: 'Ejercicios cardiovasculares y quema de grasa'
  },
  crossfit: {
    code: 'crossfit',
    name: 'CrossFit',
    description: 'WODs y ejercicios de CrossFit'
  }
};

// File mappings
const files = {
  warmup: 'warmup.json',
  calistenia: 'calistenia.json',
  gimnastic: 'gimnastic.json',
  oly: 'oly.json',
  musculacion: 'musculacion.json',
  cardio: 'cardio.json',
  crossfit: 'crossfit.json'
};

// WOD files (complete workouts, not individual exercises)
const wodFiles = {
  herowod: 'herowod.json'
};

/**
 * Normalize subcategory name to a readable format
 */
function normalizeSubcategoryName(code) {
  return code
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Extract metadata from exercise object
 */
function extractMetadata(exercise, categoryCode) {
  const metadata = {};
  const excludeFields = ['id', 'nombre', 'grupo_muscular', 'nivel'];
  
  Object.keys(exercise).forEach(key => {
    if (!excludeFields.includes(key)) {
      metadata[key] = exercise[key];
    }
  });
  
  return Object.keys(metadata).length > 0 ? JSON.stringify(metadata) : null;
}

/**
 * Import exercises from a JSON file
 */
async function importCategoryExercises(categoryCode, filePath) {
  console.log(`\n📂 Processing ${categoryCode}...`);
  
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  File not found: ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    const fileContent = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(fileContent);
    
    // Get root key (e.g., "ejercicios_calistenia")
    const rootKey = Object.keys(data)[0];
    if (!rootKey) {
      console.log(`⚠️  No root key found in ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    const categoryData = data[rootKey];
    if (!categoryData || typeof categoryData !== 'object') {
      console.log(`⚠️  Invalid structure in ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    // Get or create category
    let categoryResult = await db.query(
      'SELECT id FROM exercise_categories WHERE code = ?',
      [categoryCode]
    );
    
    let categoryId;
    if (categoryResult.rows.length === 0) {
      const category = categories[categoryCode];
      await db.query(
        'INSERT INTO exercise_categories (code, name, description) VALUES (?, ?, ?)',
        [category.code, category.name, category.description]
      );
      categoryResult = await db.query(
        'SELECT id FROM exercise_categories WHERE code = ?',
        [categoryCode]
      );
    }
    categoryId = categoryResult.rows[0].id;

    let imported = 0;
    let skipped = 0;

    // Process each subcategory
    for (const [subcategoryCode, exercises] of Object.entries(categoryData)) {
      if (!Array.isArray(exercises)) {
        console.log(`⚠️  Skipping non-array subcategory: ${subcategoryCode}`);
        continue;
      }

      console.log(`  📁 Subcategory: ${subcategoryCode} (${exercises.length} exercises)`);

      // Get or create subcategory
      let subcategoryResult = await db.query(
        'SELECT id FROM exercise_subcategories WHERE category_id = ? AND code = ?',
        [categoryId, subcategoryCode]
      );

      let subcategoryId;
      if (subcategoryResult.rows.length === 0) {
        const subcategoryName = normalizeSubcategoryName(subcategoryCode);
        await db.query(
          'INSERT INTO exercise_subcategories (category_id, code, name) VALUES (?, ?, ?)',
          [categoryId, subcategoryCode, subcategoryName]
        );
        subcategoryResult = await db.query(
          'SELECT id FROM exercise_subcategories WHERE category_id = ? AND code = ?',
          [categoryId, subcategoryCode]
        );
      }
      subcategoryId = subcategoryResult.rows[0].id;

      // Import exercises
      for (const exercise of exercises) {
        try {
          // Check if exercise already exists (by category, subcategory, and original_id)
          const existing = await db.query(
            'SELECT id FROM exercises WHERE category_id = ? AND subcategory_id = ? AND original_id = ?',
            [categoryId, subcategoryId, exercise.id]
          );

          if (existing.rows.length > 0) {
            skipped++;
            continue;
          }

          // Normalize nivel
          let nivel = exercise.nivel || 'Principiante';
          nivel = nivel.charAt(0).toUpperCase() + nivel.slice(1).toLowerCase();
          if (!['Principiante', 'Intermedio', 'Avanzado'].includes(nivel)) {
            nivel = 'Principiante';
          }

          // Extract metadata
          const metadata = extractMetadata(exercise, categoryCode);

          // Insert exercise
          await db.query(
            `INSERT INTO exercises 
             (category_id, subcategory_id, original_id, nombre, grupo_muscular, nivel, metadata) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              categoryId,
              subcategoryId,
              exercise.id,
              exercise.nombre,
              exercise.grupo_muscular || '',
              nivel,
              metadata
            ]
          );

          imported++;
        } catch (error) {
          console.error(`    ❌ Error importing exercise "${exercise.nombre}":`, error.message);
          skipped++;
        }
      }
    }

    console.log(`  ✅ ${categoryCode}: ${imported} imported, ${skipped} skipped`);
    return { imported, skipped };

  } catch (error) {
    console.error(`❌ Error processing ${categoryCode}:`, error.message);
    return { imported: 0, skipped: 0 };
  }
}

/**
 * Main import function
 */
async function importExercises() {
  console.log('🚀 Starting exercise data import...\n');

  try {
    await db.initialize();
    console.log('✅ Database connected\n');

    const dataPath = path.join(__dirname, '../../datos');
    let totalImported = 0;
    let totalSkipped = 0;

    // Import each category
    for (const [categoryCode, filename] of Object.entries(files)) {
      const filePath = path.join(dataPath, filename);
      const result = await importCategoryExercises(categoryCode, filePath);
      totalImported += result.imported;
      totalSkipped += result.skipped;
    }

    // Import WODs
    console.log('\n' + '='.repeat(50));
    console.log('🏋️  Importing WODs (Complete Workouts)...');
    console.log('='.repeat(50));
    
    let totalWODsImported = 0;
    let totalWODsSkipped = 0;

    for (const [wodKey, filename] of Object.entries(wodFiles)) {
      const filePath = path.join(dataPath, filename);
      const result = await importWODs(wodKey, filePath);
      totalWODsImported += result.imported;
      totalWODsSkipped += result.skipped;
    }

    console.log('\n' + '='.repeat(50));
    console.log('📊 Final Summary:');
    console.log(`   ✅ Exercises imported: ${totalImported}`);
    console.log(`   ⏭️  Exercises skipped: ${totalSkipped}`);
    console.log(`   ✅ WODs imported: ${totalWODsImported}`);
    console.log(`   ⏭️  WODs skipped: ${totalWODsSkipped}`);
    console.log('='.repeat(50));

    // Show statistics
    const stats = await db.query(`
      SELECT 
        ec.name as category,
        COUNT(DISTINCT e.id) as exercise_count,
        COUNT(DISTINCT es.id) as subcategory_count
      FROM exercise_categories ec
      LEFT JOIN exercise_subcategories es ON es.category_id = ec.id
      LEFT JOIN exercises e ON e.category_id = ec.id
      GROUP BY ec.id, ec.name
      ORDER BY ec.name
    `);

    console.log('\n📈 Exercises by Category:');
    stats.rows.forEach(row => {
      console.log(`   ${row.category}: ${row.exercise_count} exercises, ${row.subcategory_count} subcategories`);
    });

    // WOD statistics
    const wodStats = await db.query(`
      SELECT 
        ec.name as category,
        COUNT(w.id) as wod_count
      FROM exercise_categories ec
      LEFT JOIN wods w ON w.category_id = ec.id
      WHERE ec.code = 'crossfit'
      GROUP BY ec.id, ec.name
    `);

    if (wodStats.rows.length > 0 && wodStats.rows[0].wod_count > 0) {
      console.log('\n🏋️  WODs by Category:');
      wodStats.rows.forEach(row => {
        console.log(`   ${row.category}: ${row.wod_count} WODs`);
      });
    }

    console.log('\n🎉 Import completed successfully!');

  } catch (error) {
    console.error('\n❌ Import failed:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await db.close();
    console.log('\n👋 Database connection closed');
  }
}

/**
 * Import WODs from JSON file
 */
async function importWODs(wodKey, filePath) {
  console.log(`\n📂 Processing WODs from ${wodKey}...`);
  
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  File not found: ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    const fileContent = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(fileContent);
    
    // Get root key (e.g., "crossfit_wods_completos_con_ejercicios")
    const rootKey = Object.keys(data)[0];
    if (!rootKey) {
      console.log(`⚠️  No root key found in ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    const wodsData = data[rootKey];
    if (!wodsData || typeof wodsData !== 'object') {
      console.log(`⚠️  Invalid structure in ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    // Get CrossFit category
    let categoryResult = await db.query(
      'SELECT id FROM exercise_categories WHERE code = ?',
      ['crossfit']
    );
    
    if (categoryResult.rows.length === 0) {
      console.log('⚠️  CrossFit category not found, creating it...');
      await db.query(
        'INSERT INTO exercise_categories (code, name, description) VALUES (?, ?, ?)',
        ['crossfit', 'CrossFit', 'WODs y ejercicios de CrossFit']
      );
      categoryResult = await db.query(
        'SELECT id FROM exercise_categories WHERE code = ?',
        ['crossfit']
      );
    }
    const categoryId = categoryResult.rows[0].id;

    let imported = 0;
    let skipped = 0;

    // Process WODs - they can be objects or arrays
    for (const [subcategoryCode, wods] of Object.entries(wodsData)) {
      if (subcategoryCode === 'nota_final') continue; // Skip metadata

      let wodsToProcess = [];
      
      if (Array.isArray(wods)) {
        wodsToProcess = wods;
      } else if (typeof wods === 'object' && wods.nombre) {
        // Single WOD object
        wodsToProcess = [wods];
      } else {
        console.log(`⚠️  Skipping invalid subcategory: ${subcategoryCode}`);
        continue;
      }

      console.log(`  📁 Subcategory: ${subcategoryCode} (${wodsToProcess.length} WODs)`);

      for (const wod of wodsToProcess) {
        try {
          if (!wod.nombre) {
            console.log(`    ⚠️  Skipping WOD without nombre`);
            skipped++;
            continue;
          }

          // Check if WOD already exists
          const existing = await db.query(
            'SELECT id FROM wods WHERE category_id = ? AND nombre = ? AND subcategory_code = ?',
            [categoryId, wod.nombre, subcategoryCode]
          );

          if (existing.rows.length > 0) {
            skipped++;
            continue;
          }

          // Normalize nivel
          let nivel = wod.nivel || null;
          if (nivel) {
            nivel = nivel.charAt(0).toUpperCase() + nivel.slice(1).toLowerCase();
            if (!['Principiante', 'Intermedio', 'Avanzado'].includes(nivel)) {
              nivel = null;
            }
          }

          // Extract metadata (all fields except ejercicios, nombre, tipo, descripcion, nivel)
          const metadataFields = {};
          const excludeFields = ['ejercicios', 'nombre', 'tipo', 'descripcion', 'nivel', 'total_rondas', 'descanso_entre_rondas', 'en_honor_a'];
          
          Object.keys(wod).forEach(key => {
            if (!excludeFields.includes(key)) {
              metadataFields[key] = wod[key];
            }
          });

          const metadata = Object.keys(metadataFields).length > 0 ? JSON.stringify(metadataFields) : null;

          // Store ejercicios as JSON
          const ejerciciosJSON = JSON.stringify(wod.ejercicios || []);

          // Insert WOD
          await db.query(
            `INSERT INTO wods 
             (category_id, subcategory_code, nombre, tipo, descripcion, nivel, total_rondas, descanso_entre_rondas, en_honor_a, ejercicios, metadata) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              categoryId,
              subcategoryCode,
              wod.nombre,
              wod.tipo || null,
              wod.descripcion || null,
              nivel,
              wod.total_rondas || null,
              wod.descanso_entre_rondas || null,
              wod.en_honor_a || null,
              ejerciciosJSON,
              metadata
            ]
          );

          imported++;
        } catch (error) {
          console.error(`    ❌ Error importing WOD "${wod.nombre}":`, error.message);
          skipped++;
        }
      }
    }

    console.log(`  ✅ ${wodKey}: ${imported} WODs imported, ${skipped} skipped`);
    return { imported, skipped };

  } catch (error) {
    console.error(`❌ Error processing ${wodKey}:`, error.message);
    return { imported: 0, skipped: 0 };
  }
}

/**
 * Import WODs from JSON file
 */
async function importWODs(wodKey, filePath) {
  console.log(`\n📂 Processing WODs from ${wodKey}...`);
  
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️  File not found: ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    const fileContent = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(fileContent);
    
    // Get root key (e.g., "crossfit_wods_completos_con_ejercicios")
    const rootKey = Object.keys(data)[0];
    if (!rootKey) {
      console.log(`⚠️  No root key found in ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    const wodsData = data[rootKey];
    if (!wodsData || typeof wodsData !== 'object') {
      console.log(`⚠️  Invalid structure in ${filePath}`);
      return { imported: 0, skipped: 0 };
    }

    // Get CrossFit category
    let categoryResult = await db.query(
      'SELECT id FROM exercise_categories WHERE code = ?',
      ['crossfit']
    );
    
    if (categoryResult.rows.length === 0) {
      console.log('⚠️  CrossFit category not found, creating it...');
      await db.query(
        'INSERT INTO exercise_categories (code, name, description) VALUES (?, ?, ?)',
        ['crossfit', 'CrossFit', 'WODs y ejercicios de CrossFit']
      );
      categoryResult = await db.query(
        'SELECT id FROM exercise_categories WHERE code = ?',
        ['crossfit']
      );
    }
    const categoryId = categoryResult.rows[0].id;

    let imported = 0;
    let skipped = 0;
    const wodsArray = [];

    // Process WODs - they can be objects or arrays
    for (const [subcategoryCode, wods] of Object.entries(wodsData)) {
      if (subcategoryCode === 'nota_final') continue; // Skip metadata

      let wodsToProcess = [];
      
      if (Array.isArray(wods)) {
        wodsToProcess = wods;
      } else if (typeof wods === 'object' && wods.nombre) {
        // Single WOD object
        wodsToProcess = [wods];
      } else {
        console.log(`⚠️  Skipping invalid subcategory: ${subcategoryCode}`);
        continue;
      }

      console.log(`  📁 Subcategory: ${subcategoryCode} (${wodsToProcess.length} WODs)`);

      for (const wod of wodsToProcess) {
        try {
          if (!wod.nombre) {
            console.log(`    ⚠️  Skipping WOD without nombre`);
            skipped++;
            continue;
          }

          // Check if WOD already exists
          const existing = await db.query(
            'SELECT id FROM wods WHERE category_id = ? AND nombre = ? AND subcategory_code = ?',
            [categoryId, wod.nombre, subcategoryCode]
          );

          if (existing.rows.length > 0) {
            skipped++;
            continue;
          }

          // Normalize nivel
          let nivel = wod.nivel || null;
          if (nivel) {
            nivel = nivel.charAt(0).toUpperCase() + nivel.slice(1).toLowerCase();
            if (!['Principiante', 'Intermedio', 'Avanzado'].includes(nivel)) {
              nivel = null;
            }
          }

          // Extract metadata (all fields except ejercicios, nombre, tipo, descripcion, nivel)
          const metadataFields = {};
          const excludeFields = ['ejercicios', 'nombre', 'tipo', 'descripcion', 'nivel', 'total_rondas', 'descanso_entre_rondas', 'en_honor_a'];
          
          Object.keys(wod).forEach(key => {
            if (!excludeFields.includes(key)) {
              metadataFields[key] = wod[key];
            }
          });

          const metadata = Object.keys(metadataFields).length > 0 ? JSON.stringify(metadataFields) : null;

          // Store ejercicios as JSON
          const ejerciciosJSON = JSON.stringify(wod.ejercicios || []);

          // Insert WOD
          await db.query(
            `INSERT INTO wods 
             (category_id, subcategory_code, nombre, tipo, descripcion, nivel, total_rondas, descanso_entre_rondas, en_honor_a, ejercicios, metadata) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              categoryId,
              subcategoryCode,
              wod.nombre,
              wod.tipo || null,
              wod.descripcion || null,
              nivel,
              wod.total_rondas || null,
              wod.descanso_entre_rondas || null,
              wod.en_honor_a || null,
              ejerciciosJSON,
              metadata
            ]
          );

          imported++;
        } catch (error) {
          console.error(`    ❌ Error importing WOD "${wod.nombre}":`, error.message);
          skipped++;
        }
      }
    }

    console.log(`  ✅ ${wodKey}: ${imported} WODs imported, ${skipped} skipped`);
    return { imported, skipped };

  } catch (error) {
    console.error(`❌ Error processing ${wodKey}:`, error.message);
    return { imported: 0, skipped: 0 };
  }
}

// Run if called directly
if (require.main === module) {
  importExercises();
}

module.exports = importExercises;

