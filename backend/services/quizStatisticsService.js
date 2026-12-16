const QuizResult = require('../models/QuizResult');

// Group before unwinding questions so longer quizzes and repeat students
// do not change the weight of an attempt. Stored percentages have two decimals.
const summary = [
    { $group: {
        _id: '$studentId',
        attempts: { $sum: 1 },
        hundredths: { $sum: { $round: [{ $multiply: ['$percentage', 100] }, 0] } },
        lowest: { $min: '$percentage' },
        highest: { $max: '$percentage' }
    } },
    { $group: {
        _id: null,
        uniqueStudents: { $sum: 1 },
        totalAttempts: { $sum: '$attempts' },
        totalHundredths: { $sum: '$hundredths' },
        lowestPercentage: { $min: '$lowest' },
        highestPercentage: { $max: '$highest' }
    } }
];

// Use the saved wording as well as the ID so edits do not relabel old responses.
const questions = [
    { $unwind: '$questionResults' },
    { $group: {
        _id: { id: '$questionResults.questionId', text: '$questionResults.questionText' },
        attempts: { $sum: 1 },
        correct: { $sum: { $cond: ['$questionResults.isCorrect', 1, 0] } },
        unanswered: { $sum: { $cond: [{ $eq: ['$questionResults.selectedOptionIndex', null] }, 1, 0] } }
    } },
    { $sort: { '_id.id': 1, '_id.text': 1 } }
];

// Supply saved results for one quiz. Each submitted attempt contributes equally.
function calculateQuizStatistics(results) {
    const students = new Set();
    let totalHundredths = 0;
    let lowestPercentage = results[0]?.percentage ?? null;
    let highestPercentage = lowestPercentage;

    for (const { studentId, percentage } of results) {
        students.add(String(studentId));
        // The marking engine stores percentages to two decimal places.
        totalHundredths += Math.round(percentage * 100);
        lowestPercentage = Math.min(lowestPercentage, percentage);
        highestPercentage = Math.max(highestPercentage, percentage);
    }

    return formatSummary({
        totalAttempts: results.length, uniqueStudents: students.size, totalHundredths,
        lowestPercentage, highestPercentage
    });
}

function formatSummary(totals = {}) {
    const { totalAttempts = 0, uniqueStudents = 0, totalHundredths = 0,
        lowestPercentage = null, highestPercentage = null } = totals;
    return {
        totalAttempts,
        uniqueStudents,
        averagePercentage: totalAttempts ? Math.round(totalHundredths / totalAttempts) / 100 : null,
        lowestPercentage,
        highestPercentage
    };
}

function questionStatistics(quiz, rows) {
    const current = new Map(quiz.questionText.map((question, index) => [
        String(question._id), { text: question.questionText, number: index + 1 }
    ]));
    return rows.map(({ _id, attempts, correct, unanswered }) => {
        const question = current.get(String(_id.id));
        return {
            questionId: _id.id,
            questionText: _id.text,
            questionNumber: question?.text === _id.text ? question.number : null,
            attempts,
            correct,
            incorrect: attempts - correct - unanswered,
            unanswered,
            accuracy: Math.round(correct * 10000 / attempts) / 100
        };
    }).sort((a, b) => (a.questionNumber ?? Infinity) - (b.questionNumber ?? Infinity));
}

async function getStatisticsForQuiz(quiz) {
    // Both summaries use the same indexed set of results. No individual responses leave MongoDB.
    const [data] = await QuizResult.aggregate([
        { $match: { quizId: quiz._id } },
        { $facet: { summary, questions } }
    ]);
    return {
        ...formatSummary(data.summary[0]),
        questions: questionStatistics(quiz, data.questions)
    };
}

module.exports = { calculateQuizStatistics, getStatisticsForQuiz };
