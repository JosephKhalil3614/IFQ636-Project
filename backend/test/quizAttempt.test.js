const { expect } = require('chai');
const sinon = require('sinon');
const assert = require('node:assert/strict');

const {
    QuizAttemptContext,
    AttemptStateError
} = require('../states/QuizAttemptState');

describe('Quiz Attempt State Pattern', () => {
    let attempt;
    let context;
    const questionId = '507f1f77bcf86cd799439011';
    beforeEach(() => {
        attempt = {
            status: 'in_progress',
            submittedAt: null,
            answers: [],
            quizSnapshot: {
                questionText: [{ _id: questionId }]
            },
            save: sinon.stub().resolves()
        };
        context = new QuizAttemptContext(attempt);
    });

    it('adds a new answer', async () => {
        await context.saveAnswer(questionId, 0);
        expect(attempt.answers).to.deep.equal([
            { questionId, selectedOptionIndex: 0 }
        ]);
        expect(attempt.save.calledOnce).to.equal(true);
    });

    it('replaces an existing answer', async () => {
        await context.saveAnswer(questionId, 0);
        await context.saveAnswer(questionId, 3);
        expect(attempt.answers).to.deep.equal([
            { questionId, selectedOptionIndex: 3 }
        ]);
        expect(attempt.save.callCount).to.equal(2);
    });

    it('allows an unanswered question', async () => {
        await context.saveAnswer(questionId, 1);
        await context.saveAnswer(questionId, null);
        expect(attempt.answers).to.deep.equal([
            { questionId, selectedOptionIndex: null }
        ]);
    });

    it('rejects invalid answer options', async () => {
        for (const option of [-1, 4, 1.5, '2', undefined]) {
            await assert.rejects(
                context.saveAnswer(questionId, option),
                { statusCode: 400 }
            );
        }
        expect(attempt.answers).to.have.lengthOf(0);
        expect(attempt.save.called).to.equal(false);
    });
    it('rejects a question outside the quiz', async () => {
        await assert.rejects(
            context.saveAnswer('507f1f77bcf86cd799439012', 1),
            { statusCode: 400 }
        );
        expect(attempt.answers).to.have.lengthOf(0);
        expect(attempt.save.called).to.equal(false);
    });

    it('transitions an attempt to submitted', async () => {
        await context.submitAttempt();
        expect(attempt.status).to.equal('submitted');
        expect(attempt.submittedAt).to.be.instanceOf(Date);
        expect(attempt.save.calledOnce).to.equal(true);
    });

    it('rejects editing after the state transition', async () => {
        await context.saveAnswer(questionId, 0);
        await context.submitAttempt();
        await assert.rejects(
            context.saveAnswer(questionId, 2),
            { statusCode: 409 }
        );
        expect(attempt.answers[0].selectedOptionIndex)
            .to.equal(0);
        expect(attempt.save.callCount).to.equal(2);
    });

    it('rejects editing an already submitted attempt', async () => {
        attempt.status = 'submitted';
        context = new QuizAttemptContext(attempt);
        await assert.rejects(
            context.saveAnswer(questionId, 2),
            { statusCode: 409 }
        );
        expect(attempt.save.called).to.equal(false);
    });
    it('preserves the original date on repeat submission', async () => {
        await context.submitAttempt();
        const originalDate = attempt.submittedAt;
        context = new QuizAttemptContext(attempt);
        const result = await context.submitAttempt();
        expect(result).to.equal(attempt);
        expect(attempt.submittedAt).to.equal(originalDate);
        expect(attempt.save.calledOnce).to.equal(true);
    });
    it('rejects an invalid attempt state', () => {
        attempt.status = 'invalid';
        expect(() => new QuizAttemptContext(attempt))
            .to.throw(AttemptStateError);
    });
});