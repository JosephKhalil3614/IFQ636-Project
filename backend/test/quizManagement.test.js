
const chai = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const Quiz = require('../models/Quiz');
const User = require('../models/User');

const {
    createQuiz,
    RetrieveQuizzes,
    getQuizById,
    updateQuiz,
    deleteQuiz
} = require('../controllers/QuizController');

const {
    protect
} = require('../middleware/authMiddleware');

const { expect } = chai;

describe('Teacher Quiz Management', function () {

    let req;
    let res;
    let next;

    const teacherId = new mongoose.Types.ObjectId().toString();
    const quizId = new mongoose.Types.ObjectId().toString();

    const validQuiz = {
        quizTitle: 'Software Testing Fundamentals',
        quizDescription: 'A sample software testing quiz.',
        questionText: [
            {
                questionText: 'What does unit testing evaluate?',
                options: [
                    'Individual components',
                    'Network speed',
                    'Database size',
                    'Screen resolution'
                ],
                correctAnswer: 0
            }
        ],
        settings: {
            TimeLimit: 30,
            MaximumAttempts: 3
        }
    };

    beforeEach(function () {
        req = {
            user: {
                id: teacherId,
                role: 'teacher'
            },
            params: {
                id: quizId
            },
            body: JSON.parse(JSON.stringify(validQuiz)),
            headers: {}
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.stub().returnsThis()
        };

        next = sinon.spy();
    });

    afterEach(function () {
        sinon.restore();
    });

    describe('Quiz Creation', function () {

        it('TC01 - creates a valid teacher quiz', async function () {
            const saveStub = sinon.stub(
                Quiz.prototype,
                'save'
            ).resolves();

            await createQuiz(req, res);

            expect(saveStub.calledOnce).to.equal(true);
            expect(res.status.calledWith(201)).to.equal(true);

            expect(
                res.json.firstCall.args[0].message
            ).to.equal('Quiz created successfully');
        });

        it('TC02 - rejects a student creating a quiz', async function () {
            req.user.role = 'student';

            const saveStub = sinon.stub(
                Quiz.prototype,
                'save'
            );

            await createQuiz(req, res);

            expect(res.status.calledWith(403)).to.equal(true);
            expect(saveStub.called).to.equal(false);
        });

        it('TC03 - rejects an empty quiz title', async function () {
            req.body.quizTitle = '   ';

            await createQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

        it('TC04 - rejects a quiz without questions', async function () {
            req.body.questionText = [];

            await createQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

        it('TC05 - rejects fewer than four options', async function () {
            req.body.questionText[0].options = [
                'Option A',
                'Option B'
            ];

            await createQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

        it('TC06 - rejects an invalid correct answer', async function () {
            req.body.questionText[0].correctAnswer = 5;

            await createQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

        it('TC07 - rejects an invalid time limit', async function () {
            req.body.settings.TimeLimit = 0;

            await createQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

        it('TC08 - rejects invalid maximum attempts', async function () {
            req.body.settings.MaximumAttempts = -1;

            await createQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

    });

    describe('Quiz Retrieval', function () {

        it('TC09 - retrieves quizzes owned by the teacher', async function () {
            const quizzes = [
                {
                    _id: quizId,
                    ...validQuiz,
                    createdBy: teacherId
                }
            ];

            const sortStub = sinon.stub().resolves(quizzes);

            const findStub = sinon.stub(
                Quiz,
                'find'
            ).returns({
                sort: sortStub
            });

            await RetrieveQuizzes(req, res);

            expect(
                findStub.calledWith({
                    createdBy: teacherId
                })
            ).to.equal(true);

            expect(res.status.calledWith(200)).to.equal(true);

            expect(
                res.json.firstCall.args[0].quizzes
            ).to.deep.equal(quizzes);
        });

        it('TC10 - rejects student quiz management access', async function () {
            req.user.role = 'student';

            const findStub = sinon.stub(Quiz, 'find');

            await RetrieveQuizzes(req, res);

            expect(res.status.calledWith(403)).to.equal(true);
            expect(findStub.called).to.equal(false);
        });

        it('TC11 - retrieves an individual owned quiz', async function () {
            const quiz = {
                _id: quizId,
                ...validQuiz,
                createdBy: teacherId
            };

            const findStub = sinon.stub(
                Quiz,
                'findOne'
            ).resolves(quiz);

            await getQuizById(req, res);

            expect(
                findStub.calledWith({
                    _id: quizId,
                    createdBy: teacherId
                })
            ).to.equal(true);

            expect(res.status.calledWith(200)).to.equal(true);

            expect(
                res.json.firstCall.args[0].quiz
            ).to.deep.equal(quiz);
        });

        it('TC12 - rejects an invalid quiz ID', async function () {
            req.params.id = 'invalid-id';

            await getQuizById(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

        it('TC13 - returns 404 when no owned quiz matches', async function () {
            const findStub = sinon.stub(
                Quiz,
                'findOne'
            ).resolves(null);

            await getQuizById(req, res);

            expect(
                findStub.calledWith({
                    _id: quizId,
                    createdBy: teacherId
                })
            ).to.equal(true);

            expect(res.status.calledWith(404)).to.equal(true);
        });

    });

    describe('Quiz Updating', function () {

        it('TC14 - updates an owned quiz', async function () {
            req.body.quizTitle = 'Updated Quiz';

            const updateStub = sinon.stub(
                Quiz,
                'findOneAndUpdate'
            ).resolves({
                _id: quizId,
                ...req.body
            });

            await updateQuiz(req, res);

            expect(res.status.calledWith(200)).to.equal(true);

            const args = updateStub.firstCall.args;

            expect(args[0]).to.deep.equal({
                _id: quizId,
                createdBy: teacherId
            });

            expect(args[1].$set.quizTitle)
                .to.equal('Updated Quiz');

            expect(args[2].runValidators)
                .to.equal(true);
        });

        it('TC15 - prevents changing quiz ownership', async function () {
            req.body.createdBy =
                new mongoose.Types.ObjectId().toString();

            const updateStub = sinon.stub(
                Quiz,
                'findOneAndUpdate'
            ).resolves({
                _id: quizId
            });

            await updateQuiz(req, res);

            const updatedFields =
                updateStub.firstCall.args[1].$set;

            expect(updatedFields)
                .not.to.have.property('createdBy');

            expect(res.status.calledWith(200)).to.equal(true);
        });

        it('TC16 - rejects invalid quiz updates', async function () {
            req.body.quizTitle = '';

            const updateStub = sinon.stub(
                Quiz,
                'findOneAndUpdate'
            );

            await updateQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
            expect(updateStub.called).to.equal(false);
        });

        it('TC17 - returns 404 when update ownership check fails', async function () {
            const updateStub = sinon.stub(
                Quiz,
                'findOneAndUpdate'
            ).resolves(null);

            await updateQuiz(req, res);

            expect(
                updateStub.firstCall.args[0]
            ).to.deep.equal({
                _id: quizId,
                createdBy: teacherId
            });

            expect(res.status.calledWith(404)).to.equal(true);
        });

        it('TC18 - rejects student quiz updates', async function () {
            req.user.role = 'student';

            const updateStub = sinon.stub(
                Quiz,
                'findOneAndUpdate'
            );

            await updateQuiz(req, res);

            expect(res.status.calledWith(403)).to.equal(true);
            expect(updateStub.called).to.equal(false);
        });

    });

    describe('Quiz Deletion', function () {

        it('TC19 - deletes an owned quiz', async function () {
            const deleteStub = sinon.stub(
                Quiz,
                'findOneAndDelete'
            ).resolves({
                _id: quizId
            });

            await deleteQuiz(req, res);

            expect(
                deleteStub.calledWith({
                    _id: quizId,
                    createdBy: teacherId
                })
            ).to.equal(true);

            expect(res.status.calledWith(200)).to.equal(true);
        });

        it('TC20 - returns 404 when deletion ownership check fails', async function () {
            const deleteStub = sinon.stub(
                Quiz,
                'findOneAndDelete'
            ).resolves(null);

            await deleteQuiz(req, res);

            expect(
                deleteStub.calledWith({
                    _id: quizId,
                    createdBy: teacherId
                })
            ).to.equal(true);

            expect(res.status.calledWith(404)).to.equal(true);
        });

        it('TC21 - rejects student quiz deletion', async function () {
            req.user.role = 'student';

            const deleteStub = sinon.stub(
                Quiz,
                'findOneAndDelete'
            );

            await deleteQuiz(req, res);

            expect(res.status.calledWith(403)).to.equal(true);
            expect(deleteStub.called).to.equal(false);
        });

        it('TC22 - rejects deletion with an invalid ID', async function () {
            req.params.id = 'invalid-id';

            await deleteQuiz(req, res);

            expect(res.status.calledWith(400)).to.equal(true);
        });

    });

    describe('Authentication Middleware', function () {

        it('TC23 - rejects missing authentication tokens', async function () {
            await protect(req, res, next);

            expect(res.status.calledWith(401)).to.equal(true);
            expect(next.called).to.equal(false);
        });

        it('TC24 - rejects invalid authentication tokens', async function () {
            req.headers.authorization = 'Bearer invalid-token';

            sinon.stub(jwt, 'verify').throws(
                new Error('Invalid token')
            );

            await protect(req, res, next);

            expect(res.status.calledWith(401)).to.equal(true);
            expect(next.called).to.equal(false);
        });

        it('TC25 - accepts a valid authenticated user', async function () {
            req.headers.authorization = 'Bearer test-token';

            sinon.stub(jwt, 'verify').returns({
                id: teacherId
            });

            sinon.stub(User, 'findById').returns({
                select: sinon.stub().resolves({
                    id: teacherId,
                    role: 'teacher'
                })
            });

            await protect(req, res, next);

            expect(next.calledOnce).to.equal(true);
            expect(res.status.called).to.equal(false);
            expect(req.user.id).to.equal(teacherId);
        });

        it('TC26 - rejects a deleted or missing user', async function () {
            req.headers.authorization = 'Bearer test-token';

            sinon.stub(jwt, 'verify').returns({
                id: teacherId
            });

            sinon.stub(User, 'findById').returns({
                select: sinon.stub().resolves(null)
            });

            await protect(req, res, next);

            expect(res.status.calledWith(401)).to.equal(true);
            expect(next.called).to.equal(false);
        });

    });

    describe('Error Handling', function () {

        it('TC27 - handles database retrieval failures', async function () {
            sinon.stub(Quiz, 'find').returns({
                sort: sinon.stub().rejects(
                    new Error('Simulated database failure')
                )
            });

            sinon.stub(console, 'error');

            await RetrieveQuizzes(req, res);

            expect(res.status.calledWith(500)).to.equal(true);

            expect(
                res.json.firstCall.args[0].message
            ).to.equal('Server error');

            expect(
                res.json.firstCall.args[0]
            ).not.to.have.property('error');
        });

    });

});
