const assert = require('node:assert/strict');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const chai = require('chai');
const { Types: { ObjectId } } = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const { recordSubmittedAttempt } = require('../services/quizResultService');
const MarkingValidationError = require('../services/marking/MarkingValidationError');

chai.use(require('chai-http'));

function fixture() {
    const quiz = new Quiz({
        quizTitle: 'Numbers',
        questionText: [0, 1, 2].map((correctAnswer, i) => ({
            questionText: 'Which number is ' + (i + 1) + '?',
            options: ['One', 'Two', 'Three', 'Four'], correctAnswer
        }))
    });
    const attempt = {
        _id: new ObjectId(), studentId: new ObjectId(), quizId: quiz._id,
        status: 'submitted', submittedAt: new Date(),
        answers: [
            { questionId: quiz.questionText[1].id, selectedOptionIndex: 3 },
            { questionId: quiz.questionText[0].id, selectedOptionIndex: 0 }
        ]
    };
    return { quiz, attempt };
}

describe('Recording a submitted quiz', () => {
    afterEach(() => sinon.restore());

    it('persists calculated marks and the original question and answer text without the answer key', async () => {
        const { quiz, attempt } = fixture();
        const save = sinon.stub(QuizResult, 'create').callsFake(data => new QuizResult(data));
        const result = await recordSubmittedAttempt({ ...attempt, score: 99 }, quiz);
        assert.ok(save.calledOnce);
        await result.validate();
        assert.ok(result._id.equals(attempt._id));
        assert.ok(result.studentId.equals(attempt.studentId));
        assert.equal(result.score, 1);
        assert.equal(result.percentage, 33.33);
        assert.equal(result.unansweredCount, 1);
        quiz.quizTitle = 'Revised';
        quiz.questionText[0].options[0] = 'Changed';
        assert.equal(result.quizTitle, 'Numbers');
        assert.deepEqual(result.questionResults.map(q => q.selectedAnswer), ['One', 'Four', null]);
        assert.equal(result.questionResults[0].questionText, 'Which number is 1?');
        assert.ok(!JSON.stringify(save.firstCall.args[0]).includes('correctAnswer'));
    });

    it('rejects incomplete, mismatched or invalid submissions before writing', async () => {
        const { quiz, attempt } = fixture();
        const save = sinon.stub(QuizResult, 'create');
        for (const changes of [
            { status: 'in_progress' }, { submittedAt: new Date('invalid') }, { quizId: new ObjectId() },
            { _id: undefined }, { studentId: null }, { answers: [{ questionId: 'unknown', selectedOptionIndex: 0 }] }
        ]) {
            await assert.rejects(recordSubmittedAttempt({ ...attempt, ...changes }, quiz), MarkingValidationError);
        }
        assert.ok(save.notCalled);
    });

    it('returns the original result on a retry only for the same student and quiz', async () => {
        const { quiz, attempt } = fixture();
        const duplicate = Object.assign(new Error('duplicate'), { code: 11000 });
        sinon.stub(QuizResult, 'create').rejects(duplicate);
        const existing = { score: 3 };
        const lookup = sinon.stub(QuizResult, 'findOne').resolves(null);
        const { _id, studentId, quizId } = attempt;
        lookup.withArgs({ _id, studentId, quizId }).resolves(existing);
        assert.equal(await recordSubmittedAttempt(attempt, quiz), existing);
        await assert.rejects(recordSubmittedAttempt({ ...attempt, studentId: new ObjectId() }, quiz), duplicate);
    });
});

describe('Student result API', () => {
    const student = new User({ role: 'student' });
    const teacher = new User({ role: 'teacher' });
    const originalSecret = process.env.JWT_SECRET;
    const id = new ObjectId().toString();

    before(() => { process.env.JWT_SECRET = 'test-only-secret'; });
    after(() => {
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    });
    beforeEach(() => {
        sinon.stub(User, 'findById').callsFake(userId => ({
            select: async () => [student, teacher].find(user => user.id === userId)
        }));
    });
    afterEach(() => sinon.restore());

    function get(path, user = student) {
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
        return chai.request(app).get('/api/results' + path).set('Authorization', 'Bearer ' + token);
    }

    it('requires authentication and a current student account on both routes', async () => {
        for (const path of ['', '/' + id]) {
            assert.equal((await chai.request(app).get('/api/results' + path)).status, 401);
            assert.equal((await get(path, new User())).status, 401);
            assert.equal((await get(path, teacher)).status, 403);
        }
    });

    it('restricts history to the signed-in student and pages summaries newest first', async () => {
        const query = QuizResult.find();
        const find = sinon.stub(QuizResult, 'find').returns(query);
        sinon.stub(query, 'exec').resolves([{ score: 2 }, { score: 1 }]);
        const response = await get('?page=2&limit=1&studentId=' + teacher.id);
        assert.equal(response.status, 200);
        assert.deepEqual(find.firstCall.args[0], { studentId: student.id });
        assert.equal(query.projection().questionResults, undefined);
        assert.equal(query.projection().score, 1);
        assert.deepEqual(query.getOptions().sort, { submittedAt: -1, _id: -1 });
        assert.equal(query.getOptions().skip, 1);
        assert.deepEqual(response.body, { results: [{ score: 2 }], page: 2, hasMore: true });
    });

    it('returns an empty history when the student has no results', async () => {
        sinon.stub(QuizResult.Query.prototype, 'exec').resolves([]);
        const response = await get('');
        assert.equal(response.status, 200);
        assert.deepEqual(response.body, { results: [], page: 1, hasMore: false });
    });

    it('returns feedback for correct, incorrect and unanswered questions without private keys', async () => {
        const { quiz, attempt } = fixture();
        sinon.stub(QuizResult, 'create').callsFake(data => data);
        const saved = await recordSubmittedAttempt(attempt, quiz);
        saved.questionResults[1].correctAnswer = 1;
        sinon.stub(QuizResult.Query.prototype, 'exec').resolves(saved);
        const response = await get('/' + saved._id);
        assert.equal(response.status, 200);
        assert.equal(response.headers['cache-control'], 'no-store');
        const questions = response.body.result.questionResults;
        assert.deepEqual(questions.map(q => q.status), ['correct', 'incorrect', 'unanswered']);
        assert.equal(questions[1].selectedAnswer, 'Four');
        assert.ok(!JSON.stringify(response.body).includes('correctAnswer'));
    });

    it('uses both result and student IDs and returns 404 for an inaccessible result', async () => {
        const query = QuizResult.findOne();
        const lookup = sinon.stub(QuizResult, 'findOne').returns(query);
        sinon.stub(query, 'exec').resolves(null);
        const response = await get('/' + id + '?studentId=' + teacher.id);
        assert.deepEqual(lookup.firstCall.args[0], { _id: id, studentId: student.id });
        assert.equal(response.status, 404);
    });

    it('rejects invalid result IDs and invalid pagination before querying', async () => {
        const query = sinon.stub(QuizResult.Query.prototype, 'exec');
        for (const path of ['/invalid', '?page=0', '?limit=101', '?limit=2.5', '?page=1&page=2']) {
            assert.equal((await get(path)).status, 400);
        }
        assert.ok(query.notCalled);
    });

    it('does not disclose database errors to clients', async () => {
        sinon.stub(QuizResult.Query.prototype, 'exec').rejects(new Error('private internal details'));
        for (const path of ['', '/' + id]) {
            const response = await get(path);
            assert.equal(response.status, 500);
            assert.ok(!response.text.includes('private internal details'));
        }
    });
});
