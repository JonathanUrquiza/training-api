/**
 * Goal Routes
 */
const express = require('express');
const router = express.Router();
const GoalController = require('../controllers/GoalController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { validate, schemas } = require('../middlewares/validationMiddleware');

// All routes require authentication
router.use(authMiddleware);

// Goal routes
router.get('/stats', GoalController.getStats);
router.post('/', validate(schemas.createGoal), GoalController.create);
router.get('/', GoalController.getAll);
router.get('/:id', GoalController.getOne);
router.put('/:id', validate(schemas.updateGoal), GoalController.update);
router.put('/:id/progress', GoalController.updateProgress);
router.post('/:id/complete', GoalController.complete);
router.delete('/:id', GoalController.delete);

module.exports = router;

