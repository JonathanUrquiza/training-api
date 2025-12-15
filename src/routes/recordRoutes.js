/**
 * Record Routes
 */
const express = require('express');
const router = express.Router();
const RecordController = require('../controllers/RecordController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { validate, schemas } = require('../middlewares/validationMiddleware');

// All routes require authentication
router.use(authMiddleware);

// Record routes
router.get('/prs', RecordController.getPRs);
router.get('/exercises', RecordController.getExercises);
router.get('/recent-prs', RecordController.getRecentPRs);
router.get('/stats', RecordController.getStats);
router.post('/quick', validate(schemas.createRecord), RecordController.quickAdd);
router.get('/exercise/:exercise', RecordController.getExerciseHistory);
router.post('/', validate(schemas.createRecord), RecordController.create);
router.get('/', RecordController.getAll);
router.get('/:id', RecordController.getOne);
router.put('/:id', validate(schemas.updateRecord), RecordController.update);
router.delete('/:id', RecordController.delete);

module.exports = router;

