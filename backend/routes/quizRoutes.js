const express = require('express');
const router = express.Router();

const { createQuiz, RetrieveQuizzes, } = require('../controllers/QuizController');

const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createQuiz);

router.get('/', protect, RetrieveQuizzes);  

module.exports = router;
