const assert = require('node:assert/strict');
const { Types: { ObjectId } } = require('mongoose');
const chai = require('chai');
const sinon = require('sinon');
const jwt = require('jsonwebtoken');
const app = require('../server');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const User = require('../models/User');
const { calculateQuizStatistics } = require('../services/quizStatisticsService');

chai.use(require('chai-http'));

describe('Quiz performance statistics', () => {
    it('distinguishes a quiz with no results from a zero score', () => {
        assert.deepEqual(calculateQuizStatistics([]), {
            totalAttempts: 0,
            uniqueStudents: 0,
            averagePercentage: null,
            lowestPercentage: null,
            highestPercentage: null
        });

        const zero = calculateQuizStatistics([{ studentId: new ObjectId(), percentage: 0 }]);
        assert.equal(zero.averagePercentage, 0);
        assert.equal(zero.lowestPercentage, 0);
        assert.equal(zero.highestPercentage, 0);
    });

    it('counts a returning student once but includes every attempt in the average', () => {
        const studentId = new ObjectId();
        const statistics = calculateQuizStatistics([
            { studentId, percentage: 70 },
            { studentId: new ObjectId(), percentage: 100 },
            { studentId: new ObjectId(studentId.toString()), percentage: 45 }
        ]);

        assert.deepEqual(statistics, {
            totalAttempts: 3,
            uniqueStudents: 2,
            averagePercentage: 71.67,
            lowestPercentage: 45,
            highestPercentage: 100
        });
    });

    it('rounds a half-hundredth up when averaging stored percentages', () => {
        const statistics = calculateQuizStatistics([
            { studentId: new ObjectId(), percentage: 33.33 },
            { studentId: new ObjectId(), percentage: 33.34 }
        ]);
        assert.equal(statistics.averagePercentage, 33.34);
    });
});

describe('Teacher quiz statistics API', () => {
    const teacher = new User({ role: 'teacher' });
    const student = new User({ role: 'student' });
    const quiz = new Quiz({
        quizTitle: 'Numbers',
        questionText: [{ questionText: 'First' }, { questionText: 'Second' }]
    });
    const path = '/api/quizzes/' + quiz.id + '/statistics';
    const originalSecret = process.env.JWT_SECRET;
    let lookup, aggregate;

    before(() => { process.env.JWT_SECRET = 'statistics-test-only'; });
    after(() => {
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    });
    beforeEach(() => {
        sinon.stub(User, 'findById').callsFake(id => ({
            select: async () => [teacher, student].find(user => user.id === id)
        }));
        lookup = sinon.stub(Quiz, 'findOne').resolves(quiz);
        aggregate = sinon.stub(QuizResult, 'aggregate').resolves([{ summary: [], questions: [] }]);
    });
    afterEach(() => sinon.restore());

    function get(url = path, user = teacher) {
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
        return chai.request(app).get(url).set('Authorization', 'Bearer ' + token);
    }

    it('requires a teacher and a valid quiz ID before reading data', async () => {
        assert.equal((await chai.request(app).get(path)).status, 401);
        assert.equal((await get(path, student)).status, 403);
        assert.equal((await get('/api/quizzes/invalid/statistics')).status, 400);
        assert.ok(lookup.notCalled && aggregate.notCalled);
    });

    it('hides missing and unowned quizzes without querying results', async () => {
        lookup.resolves(null);
        const response = await get(path + '?teacherId=' + student.id);
        assert.equal(response.status, 404);
        assert.deepEqual(lookup.firstCall.args[0], { _id: quiz.id, createdBy: teacher.id });
        assert.ok(aggregate.notCalled);
    });

    it('returns an empty summary for an owned quiz with no results', async () => {
        const response = await get();
        assert.equal(response.status, 200);
        assert.equal(response.body.statistics.totalAttempts, 0);
        assert.equal(response.body.statistics.averagePercentage, null);
        assert.deepEqual(response.body.statistics.questions, []);
    });

    it('scopes the query, separates old wording and counts skipped questions in accuracy', async () => {
        const [first, second] = quiz.questionText;
        aggregate.resolves([{
            summary: [{ totalAttempts: 3, uniqueStudents: 2, totalHundredths: 20000,
                lowestPercentage: 25, highestPercentage: 100 }],
            questions: [
                { _id: { id: second._id, text: 'Old wording' }, attempts: 1, correct: 0, unanswered: 1 },
                { _id: { id: second._id, text: 'Second' }, attempts: 2, correct: 2, unanswered: 0 },
                { _id: { id: first._id, text: 'First' }, attempts: 3, correct: 1, unanswered: 1 }
            ]
        }]);
        const response = await get();
        assert.equal(response.status, 200);
        assert.equal(response.headers['cache-control'], 'no-store');
        assert.deepEqual(aggregate.firstCall.args[0][0], { $match: { quizId: quiz._id } });
        const { questions, averagePercentage } = response.body.statistics;
        assert.equal(averagePercentage, 66.67);
        assert.deepEqual(questions[0], {
            questionId: first.id, questionNumber: 1, questionText: 'First',
            attempts: 3, correct: 1, incorrect: 1, unanswered: 1, accuracy: 33.33
        });
        assert.equal(questions[1].accuracy, 100);
        assert.equal(questions[2].questionNumber, null);
        assert.equal(questions[2].accuracy, 0);
        assert.ok(!response.text.includes('studentId'));
    });

    it('does not expose database errors', async () => {
        aggregate.rejects(new Error('internal database details'));
        const response = await get();
        assert.equal(response.status, 500);
        assert.ok(!response.text.includes('internal database details'));
    });
});
