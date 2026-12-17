const mongoose = require('mongoose');
const QuizRepository = require('../repositories/QuizRepository');
const { getStatisticsForQuiz } = require('../services/quizStatisticsService');

const quizzes = new QuizRepository();

async function getQuizStatistics(req, res) {
    if (req.user.role !== 'teacher') {
        return res.status(403).json({ message: 'Only teachers can view quiz statistics.' });
    }
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({ message: 'Invalid quiz ID.' });
    }

    try {
        const quiz = await quizzes.findByIdAndTeacher(req.params.id, req.user.id);
        if (!quiz) return res.status(404).json({ message: 'Quiz not found.' });

        const statistics = await getStatisticsForQuiz(quiz);
        res.set('Cache-Control', 'no-store');
        return res.json({ quizId: quiz._id, quizTitle: quiz.quizTitle, statistics });
    } catch {
        return res.status(500).json({ message: 'Unable to load quiz statistics.' });
    }
}

module.exports = { getQuizStatistics };
