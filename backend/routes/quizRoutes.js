
const express = require('express');
const router = express.Router();

const {
    createQuiz,
    RetrieveQuizzes,
    getQuizById,
    updateQuiz,
    deleteQuiz
} = require('../controllers/QuizController');

const { protect } = require('../middleware/authMiddleware');
const { getQuizStatistics } = require('../controllers/quizStatisticsController');

// Create a new quiz.
router.post('/', protect, createQuiz);

// Retrieve all quizzes owned by the teacher.
router.get('/', protect, RetrieveQuizzes);

router.get('/:id/statistics', protect, getQuizStatistics);

// Retrieve an individual quiz.
router.get('/:id', protect, getQuizById);

// Update an existing quiz.
router.put('/:id', protect, updateQuiz);

// Delete an existing quiz.
router.delete('/:id', protect, deleteQuiz);

module.exports = router;
