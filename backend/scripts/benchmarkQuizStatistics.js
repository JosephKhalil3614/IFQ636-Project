// Optional local check. Run with a local mongod listening on port 27017.
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { performance } = require('node:perf_hooks');
const QuizResult = require('../models/QuizResult');
const { calculateQuizStatistics, getStatisticsForQuiz } = require('../services/quizStatisticsService');

const { ObjectId } = mongoose.Types;

async function benchmark() {
    const quiz = {
        _id: new ObjectId(),
        questionText: ['First', 'Second', 'Third'].map(questionText => ({ _id: new ObjectId(), questionText }))
    };
    const students = Array.from({ length: 500 }, () => new ObjectId());
    const results = Array.from({ length: 1000 }, (_, i) => ({
        _id: new ObjectId(), quizId: quiz._id, studentId: students[i % students.length],
        percentage: [0, 33.33, 66.67, 100][i % 4],
        questionResults: quiz.questionText.map((q, index) => ({
            questionId: q._id, questionText: q.questionText,
            isCorrect: index < i % 4, selectedOptionIndex: i % 4 === 0 ? null : 0
        }))
    }));

    // Only the projected fields used by the aggregation are needed in this temporary collection.
    await QuizResult.init();
    await QuizResult.collection.insertMany([...results, { ...results[0], _id: new ObjectId(), quizId: new ObjectId() }]);
    const expected = calculateQuizStatistics(results);
    const times = [];
    for (let run = 0; run <= 10; run++) {
        const start = performance.now();
        const { questions, ...summary } = await getStatisticsForQuiz(quiz);
        if (run > 0) times.push(performance.now() - start);
        assert.deepEqual(summary, expected);
        assert.deepEqual(questions.map(q => q.accuracy), [75, 50, 25]);
        assert.equal(questions[1].unanswered, 250);
        assert.equal(questions[1].incorrect, 250);
    }
    times.sort((a, b) => a - b);
    const median = (times[4] + times[5]) / 2;
    console.log(`1,000 attempts, 500 students, 3 questions. Median of 10 warm queries: ${median.toFixed(2)} ms`);
}

async function main() {
    const database = 'kan54_benchmark_' + new ObjectId().toHexString();
    mongoose.set('strictQuery', true);
    const port = Number(process.argv[2] || 27017);
    await mongoose.connect(`mongodb://127.0.0.1:${port}/${database}`, { serverSelectionTimeoutMS: 5000 });
    try {
        await benchmark();
    } finally {
        if (mongoose.connection.name === database) await QuizResult.collection.drop();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
