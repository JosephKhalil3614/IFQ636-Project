const assert = require('node:assert/strict');
const Quiz = require('../models/Quiz');
const QuizMarkingEngine = require('../services/marking/QuizMarkingEngine');
const MarkingStrategy = require('../services/marking/MarkingStrategy');
const MultipleChoiceMarkingStrategy = require('../services/marking/MultipleChoiceMarkingStrategy');
const MarkingValidationError = require('../services/marking/MarkingValidationError');

function makeQuiz() {
    return {
        questionText: [0, 1, 2].map((correctAnswer, index) => ({
            _id: `q${index + 1}`,
            questionText: `Question ${index + 1}`,
            options: ['A', 'B', 'C', 'D'],
            correctAnswer
        }))
    };
}

function answer(questionId, selectedOptionIndex) {
    return { questionId, selectedOptionIndex };
}

describe('QuizMarkingEngine', () => {
    let engine;
    beforeEach(() => { engine = new QuizMarkingEngine(); });

    it('marks all correct answers with full marks and 100 percent', () => {
        const result = engine.mark(makeQuiz(), [answer('q1', 0), answer('q2', 1), answer('q3', 2)]);
        assert.deepEqual(result, {
            score: 3, maxScore: 3, percentage: 100,
            correctCount: 3, incorrectCount: 0, unansweredCount: 0,
            questionResults: [0, 1, 2].map((index) => ({
                questionId: `q${index + 1}`, selectedOptionIndex: index,
                correctAnswer: index, isCorrect: true, marksAwarded: 1, maxMarks: 1
            }))
        });
    });

    it('matches by question ID regardless of answer order and rounds down to two places', () => {
        const result = engine.mark(makeQuiz(), [answer('q3', 0), answer('q1', 0), answer('q2', 0)]);
        assert.equal(result.score, 1);
        assert.equal(result.percentage, 33.33);
        assert.equal(result.incorrectCount, 2);
        assert.deepEqual(result.questionResults.map(item => item.isCorrect), [true, false, false]);
    });

    it('rounds a two-thirds score up to 66.67 percent', () => {
        const result = engine.mark(makeQuiz(), [answer('q1', 0), answer('q2', 1)]);
        assert.equal(result.percentage, 66.67);
        assert.equal(result.maxScore, 3);
    });

    it('gives zero marks for all incorrect answers', () => {
        const result = engine.mark(makeQuiz(), [answer('q1', 3), answer('q2', 3), answer('q3', 3)]);
        assert.equal(result.score, 0);
        assert.equal(result.percentage, 0);
        assert.equal(result.incorrectCount, 3);
        assert.equal(result.unansweredCount, 0);
    });

    it('counts explicit null and omitted questions as unanswered without reducing available marks', () => {
        const result = engine.mark(makeQuiz(), [answer('q1', null), answer('q2', 1)]);
        assert.equal(result.score, 1);
        assert.equal(result.maxScore, 3);
        assert.equal(result.unansweredCount, 2);
        assert.equal(result.incorrectCount, 0);
        assert.equal(result.questionResults[2].selectedOptionIndex, null);
        assert.equal(result.questionResults[2].isCorrect, false);
    });

    it('accepts an empty answer array as an entirely unanswered quiz', () => {
        const result = engine.mark(makeQuiz(), []);
        assert.equal(result.score, 0);
        assert.equal(result.percentage, 0);
        assert.equal(result.unansweredCount, 3);
    });

    it('does not mutate quiz or answers and produces the same result on repeated calls', () => {
        const quiz = makeQuiz();
        const answers = [answer('q1', 0)];
        const originalQuiz = structuredClone(quiz);
        const originalAnswers = structuredClone(answers);
        const firstResult = engine.mark(quiz, answers);
        assert.deepEqual(engine.mark(quiz, answers), firstResult);
        assert.deepEqual(quiz, originalQuiz);
        assert.deepEqual(answers, originalAnswers);
        firstResult.questionResults[0].marksAwarded = 100;
        assert.equal(engine.mark(quiz, answers).score, 1);
    });

    it('uses trusted quiz answer keys and ignores scores or answer keys attached to submissions', () => {
        const result = engine.mark(makeQuiz(), [{
            ...answer('q1', 3), correctAnswer: 3, score: 100, marksAwarded: 100
        }]);
        assert.equal(result.score, 0);
        assert.equal(result.questionResults[0].correctAnswer, 0);
    });

    it('accepts the existing Mongoose quiz schema and generated question ObjectIds without a database', () => {
        const quiz = new Quiz({
            quizTitle: 'Example', quizDescription: 'Example',
            questionText: [{ questionText: 'Q', options: ['A', 'B', 'C', 'D'], correctAnswer: 2 }],
            settings: { TimeLimit: 30, MaximumAttempts: 3 },
            createdBy: '507f1f77bcf86cd799439011'
        });
        const id = quiz.questionText[0]._id.toHexString();
        assert.equal(engine.mark(quiz, [answer(id, 2)]).percentage, 100);
        assert.equal(engine.mark(quiz, [answer(quiz.questionText[0]._id, 2)]).questionResults[0].questionId, id);
    });

    for (const quiz of [undefined, null, {}, { questionText: [] }, { questionText: 'invalid' }]) {
        it(`rejects a missing or empty quiz: ${JSON.stringify(quiz)}`, () => {
            assert.throws(() => engine.mark(quiz, []), MarkingValidationError);
        });
    }

    for (const answers of [undefined, null, {}, 'invalid']) {
        it(`rejects a non-array submission: ${JSON.stringify(answers)}`, () => {
            assert.throws(() => engine.mark(makeQuiz(), answers), MarkingValidationError);
        });
    }

    for (const selection of [-1, 4, 1.5, '0', true, {}, NaN, Infinity]) {
        it(`rejects an invalid selection: ${String(selection)}`, () => {
            assert.throws(() => engine.mark(makeQuiz(), [answer('q1', selection)]), MarkingValidationError);
        });
    }

    for (const entry of [null, [], 'invalid', {}, { questionId: 'q1' }, answer('', 0), answer({}, 0)]) {
        it(`rejects a malformed answer: ${JSON.stringify(entry)}`, () => {
            assert.throws(() => engine.mark(makeQuiz(), [entry]), MarkingValidationError);
        });
    }

    it('rejects answers referencing a question outside the quiz', () => {
        assert.throws(() => engine.mark(makeQuiz(), [answer('other-quiz-question', 0)]), /outside this quiz/);
    });

    it('rejects repeated answers instead of counting a question twice', () => {
        assert.throws(() => engine.mark(makeQuiz(), [answer('q1', 0), answer('q1', 1)]), /one answer per question/);
    });

    it('rejects duplicate question IDs in the quiz', () => {
        const quiz = makeQuiz();
        quiz.questionText[1]._id = 'q1';
        assert.throws(() => engine.mark(quiz, []), /IDs must be unique/);
    });

    for (const question of [null, {}, { _id: '' }, { _id: 123 }]) {
        it(`rejects a malformed quiz question: ${JSON.stringify(question)}`, () => {
            assert.throws(() => engine.mark({ questionText: [question] }, []), MarkingValidationError);
        });
    }

    it('supports an alternative strategy through the same interface (polymorphism)', () => {
        // A test-only weighted strategy demonstrates substitution; production defaults stay one mark.
        class WeightedStrategy extends MultipleChoiceMarkingStrategy {
            markQuestion(question, selection) {
                const result = super.markQuestion(question, selection);
                return { ...result, marksAwarded: result.marksAwarded * question.weight, maxMarks: question.weight };
            }
        }
        const quiz = makeQuiz();
        quiz.questionText.forEach((question, index) => { question.weight = [3, 2, 1][index]; });
        const result = new QuizMarkingEngine(new WeightedStrategy()).mark(quiz, [answer('q1', 0)]);
        assert.equal(result.score, 3);
        assert.equal(result.maxScore, 6);
        assert.equal(result.percentage, 50);
    });

    it('rejects an invalid strategy and an unimplemented abstract operation', () => {
        assert.throws(() => new QuizMarkingEngine({}), TypeError);
        assert.throws(() => new QuizMarkingEngine(new MarkingStrategy()).mark(makeQuiz(), []), /must implement/);
    });

    for (const result of [null, { isCorrect: true, marksAwarded: NaN, maxMarks: 1 },
        { isCorrect: true, marksAwarded: 2, maxMarks: 1 },
        { isCorrect: false, marksAwarded: -1, maxMarks: 1 },
        { isCorrect: false, marksAwarded: 0, maxMarks: 0 }]) {
        it(`rejects invalid strategy output: ${JSON.stringify(result)}`, () => {
            const customEngine = new QuizMarkingEngine({ markQuestion: () => result });
            assert.throws(() => customEngine.mark(makeQuiz(), []), TypeError);
        });
    }
});

describe('MultipleChoiceMarkingStrategy', () => {
    const strategy = new MultipleChoiceMarkingStrategy();

    for (const correctAnswer of [-1, 4, 1.5, '0', null, undefined]) {
        it(`rejects an invalid stored answer key even for an unanswered question: ${String(correctAnswer)}`, () => {
            const question = { ...makeQuiz().questionText[0], correctAnswer };
            assert.throws(() => strategy.markQuestion(question, null), MarkingValidationError);
        });
    }

    for (const options of [null, [], ['A', 'B', 'C'], ['A', 'B', 'C', 'D', 'E'],
        ['A', 'B', 'C', ' '], ['A', 'B', 'C', 4]]) {
        it(`rejects invalid stored options: ${JSON.stringify(options)}`, () => {
            const question = { ...makeQuiz().questionText[0], options };
            assert.throws(() => strategy.markQuestion(question, null), MarkingValidationError);
        });
    }
});
