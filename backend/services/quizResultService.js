const mongoose = require('mongoose');
const QuizResult = require('../models/QuizResult');
const QuizMarkingEngine = require('./marking/QuizMarkingEngine');
const MarkingValidationError = require('./marking/MarkingValidationError');

const engine = new QuizMarkingEngine();

/**
 * Called internally after the submission handler validates ownership and finalises
 * the attempt. Both arguments must come from the server, never the request body.
 * The snapshot is the version of the quiz presented to the student.
 */
async function recordSubmittedAttempt(attempt, quizSnapshot) {
    if (attempt?.status !== 'submitted' || !(attempt.submittedAt instanceof Date) ||
        !Number.isFinite(attempt.submittedAt.getTime())) {
        throw new MarkingValidationError('A submitted attempt with a valid submission date is required.');
    }

    const { _id, studentId, quizId, submittedAt, answers } = attempt;
    if (![_id, studentId, quizId, quizSnapshot?._id].every(id => mongoose.isObjectIdOrHexString(id)) ||
        !new mongoose.Types.ObjectId(quizId).equals(quizSnapshot._id)) {
        throw new MarkingValidationError('Valid attempt and student IDs and a matching quiz are required.');
    }

    const { questionResults, ...totals } = engine.mark(quizSnapshot, answers);
    // The engine returns questions in quiz order, even when answers arrive out of order.
    const questions = questionResults.map((result, index) => {
        const question = quizSnapshot.questionText[index];
        const { questionId, selectedOptionIndex, isCorrect, marksAwarded, maxMarks } = result;
        return {
            questionId, questionText: question.questionText, selectedOptionIndex,
            selectedAnswer: selectedOptionIndex === null ? null : question.options[selectedOptionIndex],
            isCorrect, marksAwarded, maxMarks
        };
    });

    try {
        return await QuizResult.create({
            _id, studentId, quizId, submittedAt, quizTitle: quizSnapshot.quizTitle,
            ...totals, questionResults: questions
        });
    } catch (error) {
        if (error.code !== 11000) throw error;
        // Never overwrite a recorded score or return a different student's result.
        const existing = await QuizResult.findOne({ _id, studentId, quizId });
        if (!existing) throw error;
        return existing;
    }
}

const summaryFields = '_id quizId quizTitle submittedAt score maxScore percentage ' +
    'correctCount incorrectCount unansweredCount';

async function listStudentResults(studentId, page, limit) {
    const results = await QuizResult.find({ studentId })
        .select(summaryFields)
        .sort({ submittedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit + 1)
        .lean();
    return { results: results.slice(0, limit), page, hasMore: results.length > limit };
}

async function getStudentResult(studentId, resultId) {
    const result = await QuizResult.findOne({ _id: resultId, studentId })
        .select(summaryFields + ' questionResults')
        .lean();
    if (!result) return null;

    // Keep answer keys private while students may have attempts remaining.
    const feedback = result.questionResults.map(question => {
        const { questionId, questionText, selectedOptionIndex, selectedAnswer,
            isCorrect, marksAwarded, maxMarks } = question;
        const status = selectedOptionIndex === null ? 'unanswered' : isCorrect ? 'correct' : 'incorrect';
        return { questionId, questionText, selectedOptionIndex, selectedAnswer,
            status, isCorrect, marksAwarded, maxMarks };
    });
    return { ...result, questionResults: feedback };
}

module.exports = { recordSubmittedAttempt, listStudentResults, getStudentResult };
