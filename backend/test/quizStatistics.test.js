const assert = require('node:assert/strict');
const { Types: { ObjectId } } = require('mongoose');
const { calculateQuizStatistics } = require('../services/quizStatisticsService');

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
