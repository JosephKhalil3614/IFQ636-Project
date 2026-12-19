
const express = require('express');
const router = express.Router();

const {
    RetrieveCurrentQuizzes,
    RetrieveQuiz,
    StartQuizAttempt,
    SaveAnswer,
    SubmitQuizAttempt,
    RetrieveQuizAttempt,
    RetrieveQuizAttempts

} = require('../controllers/StudentController');

const {protect} = require('../middleware/authMiddleware');

router.get('/quizzes', protect, RetrieveCurrentQuizzes);

router.get('/quizzes/:quizId', protect, RetrieveQuiz);

router.post('/quizzes/:quizId/start', protect, StartQuizAttempt);

router.patch('/attempts/:attemptId/answers', protect, SaveAnswer);

router.post('/attempts/:attemptId/submit', protect, SubmitQuizAttempt);

router.get('/attempts/:attemptId', protect, RetrieveQuizAttempt);

router.get('/attempts', protect, RetrieveQuizAttempts);


module.exports = router;
