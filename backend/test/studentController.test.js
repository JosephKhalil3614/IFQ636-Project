const { expect } = require('chai');
const sinon = require('sinon');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const resultService = require('../services/quizResultService');

describe('Student Controller', () => {

    const studentId = '1'.repeat(24);
    const quizId = '2'.repeat(24);
    const attemptId = '3'.repeat(24);
    const questionId = '4'.repeat(24);
    const owner = { _id: attemptId, studentId };
    const methods = [
        'RetrieveCurrentQuizzes',
        'RetrieveQuiz',
        'StartQuizAttempt',
        'SaveAnswer',
        'SubmitQuizAttempt',
        'RetrieveQuizAttempt',
        'RetrieveQuizAttempts'
    ];
    const path = require.resolve('../controllers/StudentController');
    let controller, previous, req, attempt, summary, stubs, mark;
    const query = data => ({
        select: sinon.stub().resolves(data)
    });
    const owned = data => stubs.attemptOne.returns(query(data));
    async function call(method, status) {
        const res = {
            status: sinon.stub().returnsThis(),
            json: sinon.stub().returnsThis()
        };
        await controller[method](req, res);
        expect(res.status.calledOnceWithExactly(status))
            .to.equal(true);
        expect(res.json.calledOnce).to.equal(true);
        return res.json.firstCall.args[0];
    }
    beforeEach(() => {
        req = {
            user: { id: studentId, role: 'student' },
            params: { quizId, attemptId },
            body: { questionId, selectedOptionIndex: 1 }
              };
        summary = {
            _id: quizId,
            quizTitle: 'Test quiz',
            settings: { MaximumAttempts: 2 }
        };
        const snapshot = {
            ...summary,
            isPublished: true,
            questionText: [{
                _id: questionId,
                questionText: 'Question',
                options: ['A', 'B', 'C', 'D'],
                correctAnswer: 1
            }]
        };
        attempt = {
            ...owner,
            quizId,
            status: 'in_progress',
            answers: [],
            submittedAt: null,
            quizSnapshot: snapshot,
            save: sinon.stub().resolves()
        };
        stubs = {
            quizzes: sinon.stub(Quiz, 'find')
                .returns(query([summary])),
            quizOne: sinon.stub(Quiz, 'findOne')
                .resolves({
                    ...snapshot,
                    toObject: () => snapshot
                }),
            attemptOne: sinon.stub(QuizAttempt, 'findOne')
                .resolves(null),
            count: sinon.stub(QuizAttempt, 'countDocuments')
                .resolves(0),
            create: sinon.stub(QuizAttempt, 'create')
                .resolves(attempt),
            history: sinon.stub(QuizAttempt, 'find').returns({
                select: sinon.stub().returns({
                    sort: sinon.stub().resolves([{
                        ...owner,
                        status: 'in_progress'
                    }])
                })
            })
        };
        mark = sinon.stub(resultService, 'recordSubmittedAttempt')
            .resolves({ _id: attemptId });
        previous = require.cache[path];
        delete require.cache[path];
        controller = require(path);
        sinon.stub(console, 'error');
    });
    afterEach(() => {
        sinon.restore();
        delete require.cache[path];

        if (previous) require.cache[path] = previous;
    });
    it('rejects unauthorised roles', async () => {
        req.user.role = 'teacher';
        for (const method of methods)
            await call(method, 403);
        delete req.user;
        await call('RetrieveCurrentQuizzes', 403);
        for (const stub of Object.values(stubs))
            expect(stub.called).to.equal(false);
        expect(mark.called).to.equal(false);
    });

    it('retrieves published quizzes', async () => {
        const body = await call('RetrieveCurrentQuizzes', 200);
        expect(body.quizzes).to.deep.equal([summary]);
        expect(stubs.quizzes.calledWith({
            isPublished: true
        })).to.equal(true);
        expect(stubs.quizzes.firstCall.returnValue.select
            .calledWith('quizTitle quizDescription settings'))
            .to.equal(true);
    });

    it('retrieves a published quiz', async () => {
        stubs.quizOne.returns(query(summary));
        const body = await call('RetrieveQuiz', 200);
        expect(body.quiz).to.deep.equal(summary);
        expect(stubs.quizOne.calledWith({
            _id: quizId,
            isPublished: true
        })).to.equal(true);
        expect(stubs.quizOne.firstCall.returnValue.select
            .calledWith('quizTitle quizDescription settings'))
            .to.equal(true);
    });

    it('starts an attempt without exposing correct answers', async () => {
        const body = await call('StartQuizAttempt', 201);
        expect(body.attemptId).to.equal(attemptId);
        expect(body.questions[0])
            .not.to.have.property('correctAnswer');
        expect(body).not.to.have.property('quizSnapshot');
        expect(stubs.quizOne.calledWith({
            _id: quizId,
            isPublished: true
        })).to.equal(true);
        expect(stubs.attemptOne.calledWith({
            quizId,
            studentId,
            status: 'in_progress'
        })).to.equal(true);
        expect(stubs.create.calledWith({
            studentId,
            quizId,
            quizSnapshot: attempt.quizSnapshot
        })).to.equal(true);
    });

    it('prevents a second active attempt', async () => {
        stubs.attemptOne.resolves(attempt);
        await call('StartQuizAttempt', 400);
        expect(stubs.create.called).to.equal(false);
    });

    it('enforces maximum attempts', async () => {
        stubs.count.resolves(2);
        await call('StartQuizAttempt', 400);
        expect(stubs.count.calledWith({
            studentId,
            quizId
        })).to.equal(true);
        expect(stubs.create.called).to.equal(false);
    });

    it('saves an answer', async () => {
        owned(attempt);
        await call('SaveAnswer', 200);
        expect(attempt.answers).to.deep.equal([req.body]);
        expect(attempt.save.calledOnce).to.equal(true);
        expect(stubs.attemptOne.calledWith(owner))
            .to.equal(true);
    });

    it('prevents changes after submission', async () => {
        attempt.status = 'submitted';
        owned(attempt);
        await call('SaveAnswer', 409);
        expect(attempt.save.called).to.equal(false);
    });

    it('submits the attempt and calls marking', async () => {
        owned(attempt);
        const body = await call('SubmitQuizAttempt', 200);
        expect(body.status).to.equal('submitted');
        expect(body.resultId).to.equal(attemptId);
        expect(mark.calledWith(
            attempt,
            attempt.quizSnapshot
        )).to.equal(true);
        expect(attempt.save.calledBefore(mark)).to.equal(true);
    });

    it('retrieves an attempt without its answer key', async () => {
        owned(attempt);
        const body = await call('RetrieveQuizAttempt', 200);
        expect(body.attemptId).to.equal(attemptId);
        expect(body.questions[0])
            .not.to.have.property('correctAnswer');
        expect(body).not.to.have.property('quizSnapshot');
        expect(stubs.attemptOne.calledWith(owner))
            .to.equal(true);
    });

    it('retrieves the students attempt history', async () => {

        const body = await call('RetrieveQuizAttempts', 200);
        expect(body.attempts).to.have.lengthOf(1);
        expect(stubs.history.calledWith({
            studentId
        })).to.equal(true);
        expect(stubs.history.firstCall.returnValue.select
            .calledWith('quizId status startedAt submittedAt'))
            .to.equal(true);
    });

    it('rejects inaccessible attempts', async () => {
        owned(null);
        for (const method of [
            'SaveAnswer',
            'SubmitQuizAttempt',
            'RetrieveQuizAttempt'
        ]) {
            await call(method, 404);
            expect(stubs.attemptOne.lastCall.args[0])
                .to.deep.equal(owner);
        }
        expect(mark.called).to.equal(false);
    });

    it('rejects invalid IDs', async () => {
        req.params.quizId = 'invalid';
        for (const method of [
            'RetrieveQuiz',
            'StartQuizAttempt'
        ]) {
            await call(method, 400);
        }
        req.params.quizId = quizId;
        req.params.attemptId = 'invalid';
        for (const method of [
            'SaveAnswer',
            'SubmitQuizAttempt',
            'RetrieveQuizAttempt'
        ]) {
            await call(method, 400);
        }
        expect(stubs.quizOne.called || stubs.attemptOne.called)
            .to.equal(false);
    });

    it('handles database errors', async () => {
        const lookups = [
            stubs.quizzes,
            stubs.quizOne,
            stubs.quizOne,
            stubs.attemptOne,
            stubs.attemptOne,
            stubs.attemptOne,
            stubs.history
        ];
        for (let i = 0; i < methods.length; i++) {
            lookups[i].throws(new Error('Database error'));
            const body = await call(methods[i], 500);
            expect(body.message).to.equal('Server error');
        }
    });
});