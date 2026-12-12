const MultipleChoiceMarkingStrategy = require('./MultipleChoiceMarkingStrategy');
const MarkingValidationError = require('./MarkingValidationError');

function normaliseId(value) {
    // Accept plain IDs and MongoDB ObjectIds without depending on Mongoose.
    const id = value && typeof value.toHexString === 'function' ? value.toHexString() : value;
    if (typeof id !== 'string' || id.trim() === '') {
        throw new MarkingValidationError('Question IDs must be non-empty strings or ObjectIds.');
    }
    return id;
}

class QuizMarkingEngine {
    constructor(strategy = new MultipleChoiceMarkingStrategy()) {
        if (!strategy || typeof strategy.markQuestion !== 'function') {
            throw new TypeError('A marking strategy must provide markQuestion.');
        }
        this.strategy = strategy;
    }

    /**
     * quiz: trusted server-side quiz or snapshot, using the existing questionText array.
     * answers: [{ questionId, selectedOptionIndex }]. Omitted questions and null
     * selections are unanswered; callers must supply an array, even when empty.
     * Returns a new result without changing inputs or accessing a database.
     * Results include answer keys: a future API must enforce feedback visibility.
     */
    mark(quiz, answers) {
        if (!quiz || !Array.isArray(quiz.questionText) || quiz.questionText.length === 0) {
            throw new MarkingValidationError('A quiz must contain at least one question.');
        }
        if (!Array.isArray(answers)) {
            throw new MarkingValidationError('Answers must be an array.');
        }

        const questionsById = new Map();
        for (const question of quiz.questionText) {
            const id = normaliseId(question && question._id);
            if (questionsById.has(id)) {
                throw new MarkingValidationError('Quiz question IDs must be unique.');
            }
            questionsById.set(id, question);
        }

        const answersById = new Map();
        for (const answer of answers) {
            if (!answer || typeof answer !== 'object' || Array.isArray(answer)) {
                throw new MarkingValidationError('Each answer must contain a questionId and selectedOptionIndex.');
            }
            const id = normaliseId(answer.questionId);
            if (!questionsById.has(id)) {
                throw new MarkingValidationError('An answer references a question outside this quiz.');
            }
            if (answersById.has(id)) {
                throw new MarkingValidationError('Only one answer per question is allowed.');
            }
            if (answer.selectedOptionIndex === undefined) {
                throw new MarkingValidationError('Each answer must include selectedOptionIndex; use null for unanswered.');
            }
            answersById.set(id, answer.selectedOptionIndex);
        }

        let score = 0;
        let maxScore = 0;
        let correctCount = 0;
        let incorrectCount = 0;
        let unansweredCount = 0;
        const questionResults = [];

        for (const [questionId, question] of questionsById) {
            const selectedOptionIndex = answersById.has(questionId) ? answersById.get(questionId) : null;
            const result = this.strategy.markQuestion(question, selectedOptionIndex);
            if (!result || typeof result.isCorrect !== 'boolean' ||
                !Number.isFinite(result.marksAwarded) || !Number.isFinite(result.maxMarks) ||
                result.maxMarks <= 0 || result.marksAwarded < 0 || result.marksAwarded > result.maxMarks) {
                throw new TypeError('The marking strategy returned an invalid result.');
            }

            score += result.marksAwarded;
            maxScore += result.maxMarks;
            if (selectedOptionIndex === null) unansweredCount++;
            else if (result.isCorrect) correctCount++;
            else incorrectCount++;

            questionResults.push({
                questionId,
                selectedOptionIndex,
                correctAnswer: result.correctAnswer,
                isCorrect: result.isCorrect,
                marksAwarded: result.marksAwarded,
                maxMarks: result.maxMarks
            });
        }

        return {
            score,
            maxScore,
            percentage: Math.round((score / maxScore) * 10000) / 100,
            correctCount,
            incorrectCount,
            unansweredCount,
            questionResults
        };
    }
}

module.exports = QuizMarkingEngine;
