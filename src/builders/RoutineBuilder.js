/**
 * RoutineBuilder
 * Builder Pattern - Generates complete workout routines based on level and time
 * 
 * This builder creates full workout routines by combining exercises from
 * different categories based on the user's level and available time.
 */
const WorkoutBuilder = require('./WorkoutBuilder');

class RoutineBuilder {
  constructor(exerciseData) {
    this.exerciseData = exerciseData;
    this.workoutBuilder = new WorkoutBuilder();
    
    // Level configurations
    this.levelConfig = {
      'Principiante': {
        sequence: ['warmup', 'calistenia', 'oly', 'musculacion', 'crossfit'],
        distribution: { warmup: 15, calistenia: 25, oly: 20, musculacion: 25, crossfit: 15 }
      },
      'Intermedio': {
        sequence: ['warmup', 'calistenia', 'oly', 'cardio', 'crossfit'],
        distribution: { warmup: 12, calistenia: 22, oly: 23, cardio: 23, crossfit: 20 }
      },
      'Avanzado': {
        sequence: ['warmup', 'calistenia', 'gimnastic', 'oly', 'musculacion', 'cardio', 'crossfit'],
        distribution: { warmup: 10, calistenia: 15, gimnastic: 15, oly: 18, musculacion: 15, cardio: 12, crossfit: 15 }
      }
    };

    this.blockNames = {
      warmup: 'Calentamiento',
      calistenia: 'Calistenia',
      gimnastic: 'Gimnástico',
      oly: 'Levantamiento Olímpico',
      musculacion: 'Musculación',
      cardio: 'Cardio',
      crossfit: 'CrossFit'
    };
  }

  /**
   * Generate a complete workout routine
   */
  generateRoutine(userId, level, totalMinutes) {
    const config = this.levelConfig[level];
    if (!config) {
      throw new Error(`Invalid level: ${level}`);
    }

    this.workoutBuilder
      .reset()
      .forUser(userId)
      .atLevel(level)
      .withDuration(totalMinutes);

    // Calculate time for each block
    const blockTimes = this.calculateBlockTimes(config.distribution, totalMinutes);

    // Add each block with exercises
    for (const blockKey of config.sequence) {
      const blockTime = blockTimes[blockKey];
      const exercises = this.selectExercises(blockKey, level, blockTime);
      
      this.workoutBuilder.addBlock(
        this.blockNames[blockKey],
        exercises,
        blockTime
      );
    }

    return this.workoutBuilder.build();
  }

  /**
   * Calculate time for each block based on distribution percentages
   */
  calculateBlockTimes(distribution, totalMinutes) {
    const times = {};
    let remaining = totalMinutes;
    const keys = Object.keys(distribution);

    keys.forEach((key, index) => {
      if (index === keys.length - 1) {
        // Last block gets remaining time to avoid rounding issues
        times[key] = remaining;
      } else {
        const time = Math.round((distribution[key] / 100) * totalMinutes);
        times[key] = time;
        remaining -= time;
      }
    });

    return times;
  }

  /**
   * Select exercises for a block based on level and time
   */
  selectExercises(blockKey, level, blockMinutes) {
    const exercisePool = this.exerciseData[blockKey];
    if (!exercisePool || !Array.isArray(exercisePool)) {
      return [];
    }

    // Filter exercises by level
    const levelPriority = {
      'Principiante': ['principiante'],
      'Intermedio': ['principiante', 'intermedio'],
      'Avanzado': ['principiante', 'intermedio', 'avanzado']
    };

    const allowedLevels = levelPriority[level];
    const eligibleExercises = exercisePool.filter(ex => 
      allowedLevels.includes(ex.nivel?.toLowerCase() || 'principiante')
    );

    // CrossFit block: only select 1 WOD
    if (blockKey === 'crossfit') {
      return this.randomSelect(eligibleExercises, 1);
    }

    // Calculate how many exercises based on time
    // Assume average 3-5 minutes per exercise
    const avgExerciseTime = 4;
    const numExercises = Math.max(2, Math.ceil(blockMinutes / avgExerciseTime));

    // Randomly select exercises
    return this.randomSelect(eligibleExercises, numExercises);
  }

  /**
   * Randomly select n items from an array
   */
  randomSelect(array, n) {
    if (array.length <= n) {
      return [...array];
    }

    const selected = [];
    const indices = new Set();

    while (selected.length < n) {
      const index = Math.floor(Math.random() * array.length);
      if (!indices.has(index)) {
        indices.add(index);
        selected.push({
          id: array[index].id,
          nombre: array[index].nombre,
          grupoMuscular: array[index].grupo_muscular,
          nivel: array[index].nivel
        });
      }
    }

    return selected;
  }

  /**
   * Preview routine without building (returns structure only)
   */
  previewRoutine(level, totalMinutes) {
    const config = this.levelConfig[level];
    if (!config) {
      throw new Error(`Invalid level: ${level}`);
    }

    const blockTimes = this.calculateBlockTimes(config.distribution, totalMinutes);

    return {
      level,
      totalMinutes,
      blocks: config.sequence.map(blockKey => ({
        key: blockKey,
        name: this.blockNames[blockKey],
        duration: blockTimes[blockKey],
        // CrossFit only has 1 WOD
        exerciseCount: blockKey === 'crossfit' ? 1 : Math.ceil(blockTimes[blockKey] / 4)
      }))
    };
  }
}

module.exports = RoutineBuilder;

