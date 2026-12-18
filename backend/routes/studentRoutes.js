
const express = require('express');
const router = express.Router();

const {
    RetrieveCurrentQuizzes,
    RetrieveQuiz,
    StartQuizAttempt
} = require('../controllers/StudentController');

const {
    protect
} = require('../middleware/authMiddleware');

router.get('/quizzes', protect, RetrieveCurrentQuizzes);

router.get('/quizzes/:quizId', protect, RetrieveQuiz);

router.post('/quizzes/:quizId/start', protect, StartQuizAttempt);

router.patch('/attempts/:attemptId', protect, SaveAnswer);

router.post('/attempts/:attemptId/submit', protect, SubmitQuizAttempt);

router.get('/attempts/:attemptId/results', protect, RetrieveQuizResults);

module.exports = router;
