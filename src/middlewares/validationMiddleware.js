/**
 * Validation Middleware
 * Request validation using Joi
 */
const Joi = require('joi');

/**
 * Generic validation middleware factory
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors
      });
    }

    req[property] = value;
    next();
  };
};

// Validation schemas
const schemas = {
  // Auth
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    name: Joi.string().min(2).max(100).required()
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  // Workout
  createWorkout: Joi.object({
    duration: Joi.number().min(15).max(180).required()
  }),

  updateWorkout: Joi.object({
    notes: Joi.string().max(500).allow(''),
    completed: Joi.boolean()
  }),

  // Goal
  createGoal: Joi.object({
    description: Joi.string().min(3).max(200).required(),
    type: Joi.string().valid('weight', 'reps', 'time', 'workouts', 'custom').required(),
    targetValue: Joi.number().positive().required(),
    deadline: Joi.date().iso().allow(null)
  }),

  updateGoal: Joi.object({
    description: Joi.string().min(3).max(200),
    type: Joi.string().valid('weight', 'reps', 'time', 'workouts', 'custom'),
    targetValue: Joi.number().positive(),
    currentValue: Joi.number().min(0),
    deadline: Joi.date().iso().allow(null),
    completed: Joi.boolean()
  }),

  // Record
  createRecord: Joi.object({
    exercise: Joi.string().min(2).max(100).required(),
    type: Joi.string().valid('weight', 'reps', 'time', 'distance').required(),
    value: Joi.number().min(0).required(),
    notes: Joi.string().max(200).allow('')
  }),

  updateRecord: Joi.object({
    exercise: Joi.string().min(2).max(100),
    type: Joi.string().valid('weight', 'reps', 'time', 'distance'),
    value: Joi.number().min(0),
    notes: Joi.string().max(200).allow('')
  }),

  // Query params
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20)
  }),

  dateRange: Joi.object({
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso()
  }),

  calendarQuery: Joi.object({
    year: Joi.number().integer().min(2020).max(2100).required(),
    month: Joi.number().integer().min(1).max(12).required()
  })
};

module.exports = { validate, schemas };

