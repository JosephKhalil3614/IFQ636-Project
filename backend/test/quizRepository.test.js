const { expect } = require('chai');
const sinon = require('sinon');
const QuizRepository = require('../repositories/QuizRepository');

describe('Quiz Repository Pattern', function () {
    let model;
    let repository;
    let saveStub;

    const teacherId = 'teacher-001';
    const quizId = 'quiz-001';

    const quizData = {
        quizTitle: 'Software Development Fundamentals',
        quizDescription: 'Software development knowledge',
        questionText: [
            {
                questionText: 'What does API stand for?',
                options: [
                    'Application Programming Interface',
                    'Automated Program Installation',
                    'Application Process Integration',
                    'Advanced Programming Input'
                ],
                correctAnswer: 0
            }
        ],
        settings: {
            TimeLimit: 15,
            MaximumAttempts: 2
        }
    };

    beforeEach(function () {
        saveStub = sinon.stub().resolves();

        model = function (data) {
            Object.assign(this, data);
            this.save = saveStub;
        };

        model.find = sinon.stub();
        model.findOne = sinon.stub();
        model.findOneAndUpdate = sinon.stub();
        model.findOneAndDelete = sinon.stub();

        repository = new QuizRepository(model);
    });

    afterEach(function () {
        sinon.restore();
    });

    it('RP01 - supports dependency injection', function () {
        expect(repository).to.be.instanceOf(QuizRepository);
        expect(repository.model).to.equal(undefined);
        expect(Object.keys(repository)).to.deep.equal([]);
    });

    it('RP02 - creates and persists a teacher-owned quiz', async function () {
        const result = await repository.create(
            quizData,
            teacherId
        );

        expect(result.quizTitle).to.equal(quizData.quizTitle);
        expect(result.createdBy).to.equal(teacherId);
        expect(saveStub.calledOnce).to.equal(true);
    });

    it('RP03 - prevents ownership spoofing during creation', async function () {
        const result = await repository.create(
            {
                ...quizData,
                createdBy: 'another-teacher'
            },
            teacherId
        );

        expect(result.createdBy).to.equal(teacherId);
    });

    it('RP04 - retrieves only the teachers quizzes', async function () {
        const quizzes = [{ ...quizData, createdBy: teacherId }];
        const sortStub = sinon.stub().resolves(quizzes);

        model.find.returns({ sort: sortStub });

        const result = await repository.findAllByTeacher(
            teacherId
        );

        expect(model.find.firstCall.args[0]).to.deep.equal({
            createdBy: teacherId
        });

        expect(sortStub.firstCall.args[0]).to.deep.equal({
            _id: -1
        });

        expect(result).to.deep.equal(quizzes);
    });

    it('RP05 - retrieves an individual owned quiz', async function () {
        const quiz = { _id: quizId, ...quizData };

        model.findOne.resolves(quiz);

        const result = await repository.findByIdAndTeacher(
            quizId,
            teacherId
        );

        expect(model.findOne.firstCall.args[0]).to.deep.equal({
            _id: quizId,
            createdBy: teacherId
        });

        expect(result).to.deep.equal(quiz);
    });

    it('RP06 - updates quizzes with validation and ownership protection', async function () {
        model.findOneAndUpdate.resolves({
            _id: quizId,
            ...quizData
        });

        await repository.update(
            quizId,
            teacherId,
            {
                ...quizData,
                createdBy: 'another-teacher'
            }
        );

        const args = model.findOneAndUpdate.firstCall.args;

        expect(args[0]).to.deep.equal({
            _id: quizId,
            createdBy: teacherId
        });

        expect(args[1].$set).to.deep.equal(quizData);

        expect(args[1].$set).not.to.have.property('createdBy');

        expect(args[2]).to.deep.equal({
            new: true,
            runValidators: true
        });
    });

    it('RP07 - deletes only an owned quiz', async function () {
        model.findOneAndDelete.resolves({ _id: quizId });

        const result = await repository.delete(
            quizId,
            teacherId
        );

        expect(
            model.findOneAndDelete.firstCall.args[0]
        ).to.deep.equal({
            _id: quizId,
            createdBy: teacherId
        });

        expect(result._id).to.equal(quizId);
    });

    it('RP08 - propagates database errors to the controller', async function () {
        const failure = new Error('Database unavailable');

        model.findOne.rejects(failure);

        let caughtError;

        try {
            await repository.findByIdAndTeacher(
                quizId,
                teacherId
            );
        } catch (error) {
            caughtError = error;
        }

        expect(caughtError).to.equal(failure);
    });
});
