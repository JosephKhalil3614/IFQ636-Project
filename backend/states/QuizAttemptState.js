class AttemptStateError extends Error {
    constructor(message, statusCode = 409) {
        super(message);
        this.statusCode = statusCode;
    }
}

class QuizAttemptState {
    async saveAnswer() {
        throw new Error ('Method not implemented');
}
    async submitAttempt() {
        throw new Error ('Method not implemented');
    }
}

class InProgressAttemptState extends QuizAttemptState {
    async saveAnswer(context, questionId, selectedOptionIndex) {
        const attempt = context.attempt;
        const question = attempt.quizSnapshot.questionText.find(
            q => String(q._id) == String(questionId).toLowerCase());

            if (!question) {
                throw new AttemptStateError('Question does not belong to this quiz', 400);
            }

            if (selectedOptionIndex !== null &&
            (!Number.isInteger(selectedOptionIndex) ||
            selectedOptionIndex < 0 ||
            selectedOptionIndex > 3)) {

            throw new AttemptStateError(
                'Invalid answer option', 400
            );
        }
            const existingAnswer = attempt.answers.find(
            answer => String(answer.questionId) === String(question._id)
        );
            if (existingAnswer) {
            existingAnswer.selectedOptionIndex = selectedOptionIndex;
          } else {
            attempt.answers.push({
                questionId: question._id,
                selectedOptionIndex
            });
        }
            await attempt.save()
            return attempt  

        }
        async submitAttempt(context) {
            const attempt = context.attempt;
            attempt.status = 'submitted'
            attempt.submittedAt = new Date();

            await attempt.save();
            context.state = new SubmittedState();
            return attempt;
        }
    }
class SubmittedState extends QuizAttemptState {
    async saveAnswer() {
        throw new AttemptStateError(
            'Cannot modify a submitted quiz'
        );
    }
    async submitAttempt(context) {
        return context.attempt;
    }
}
class QuizAttemptContext {
    constructor(attempt) {
        this.attempt = attempt;
        if (attempt.status === 'in_progress') {
            this.state = new InProgressAttemptState();
        } else if (attempt.status === 'submitted') {
            this.state = new SubmittedState();
        } else {
            throw new AttemptStateError('Invalid attempt status');
        }
    }
    async saveAnswer(questionId, selectedOptionIndex) {
        return this.state.saveAnswer(
            this, questionId, selectedOptionIndex
        );
    }
    async submitAttempt() {
        return this.state.submitAttempt(this);
    }
}
            
       module.exports = {QuizAttemptContext, AttemptStateError}     
