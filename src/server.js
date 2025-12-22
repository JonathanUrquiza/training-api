/**
 * Training Tracker API Server
 * Main entry point for the backend application
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

// Load environment variables
const environment = require('./config/environment');

// Initialize database
const db = require('./config/database');

// Import routes
const routes = require('./routes');

// Import middlewares
const { notFoundHandler, errorHandler } = require('./middlewares/errorMiddleware');

// Import services
const WorkoutService = require('./services/WorkoutService');

// Create Express app
const app = express();

// Trust proxy for Heroku (required for rate limiting)
if (environment.isProduction) {
  app.set('trust proxy', 1);
}

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: environment.isProduction 
    ? [environment.frontendUrl, /\.vercel\.app$/] 
    : ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging in development
if (environment.isDevelopment) {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// API routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Training Tracker API',
    version: '1.0.0',
    status: 'running',
    documentation: '/api/health'
  });
});

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Load exercise data
async function loadExerciseData() {
  // Use datos folder inside backend for Heroku deployment
  const dataPath = path.join(__dirname, '../datos');
  const exerciseData = {};

  const files = {
    warmup: 'warmup.json',
    calistenia: 'calistenia.json',
    gimnastic: 'gimnastic.json',
    oly: 'oly.json',
    musculacion: 'musculacion.json',
    cardio: 'cardio.json',
    crossfit: 'crossfit.json',
    herowod: 'herowod.json' // WODs completos de CrossFit
  };

  for (const [key, filename] of Object.entries(files)) {
    const filePath = path.join(dataPath, filename);
    try {
      if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        // Extract exercises from the root object (which has different names per file)
        // Each file has a structure like: { "ejercicios_*": { "subcategory1": [...], "subcategory2": [...] } }
        const rootKey = Object.keys(data)[0];
        if (rootKey && typeof data[rootKey] === 'object') {
          // Flatten all subcategories into a single array
          exerciseData[key] = Object.values(data[rootKey]).flat();
        } else if (Array.isArray(data)) {
          exerciseData[key] = data;
        } else {
          exerciseData[key] = [];
        }
        console.log(`✅ Loaded ${exerciseData[key].length} exercises from ${filename}`);
      } else {
        console.log(`⚠️ File not found: ${filename} (path: ${filePath})`);
        exerciseData[key] = [];
      }
    } catch (error) {
      console.error(`❌ Error loading ${filename}:`, error.message);
      exerciseData[key] = [];
    }
  }

  WorkoutService.setExerciseData(exerciseData);
  return exerciseData;
}

// Start server
async function start() {
  try {
    // Initialize database connection (wait for it to complete)
    await db.initialize();

    // Load exercise data
    await loadExerciseData();
    console.log('✅ Exercise data loaded');

    // Start listening
    const PORT = environment.port;
    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on port ${PORT}`);
      console.log(`📍 Environment: ${environment.nodeEnv}`);
      console.log(`🔗 API URL: http://localhost:${PORT}/api`);
      console.log(`❤️  Health: http://localhost:${PORT}/api/health\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('\n👋 SIGTERM received, shutting down gracefully...');
  await db.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\n👋 SIGINT received, shutting down gracefully...');
  await db.close();
  process.exit(0);
});

// Start the server
start();

module.exports = app;

