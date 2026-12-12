const MarkingStrategy = require('./MarkingStrategy');
const MarkingValidationError = require('./MarkingValidationError');

class MultipleChoiceMarkingStrategy extends MarkingStrategy {
    // null represents an unanswered question. Indexes are zero-based.
    markQuestion(question, selectedOptionIndex) {
        if (!question || !Array.isArray(question.options) ||
            question.options.length !== 4 ||
            !question.options.every(option => typeof option === 'string' && option.trim() !== '')) {
            throw new MarkingValidationError('Each question must have exactly four non-empty answer options.');
        }

        if (!Number.isInteger(question.correctAnswer) ||
            question.correctAnswer < 0 || question.correctAnswer >= question.options.length) {
            throw new MarkingValidationError('Each question must have a valid integer correct-answer index.');
        }

        if (selectedOptionIndex !== null &&
            (!Number.isInteger(selectedOptionIndex) ||
             selectedOptionIndex < 0 || selectedOptionIndex >= question.options.length)) {
            throw new MarkingValidationError('Selected option indexes must be integers from 0 to 3, or null.');
        }

        const isCorrect = selectedOptionIndex === question.correctAnswer;
        return {
            correctAnswer: question.correctAnswer,
            isCorrect,
            marksAwarded: isCorrect ? 1 : 0,
            maxMarks: 1
        };
    }
}

module.exports = MultipleChoiceMarkingStrategy;
