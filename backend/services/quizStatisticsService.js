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

    return {
        totalAttempts: results.length,
        uniqueStudents: students.size,
        averagePercentage: results.length ? Math.round(totalHundredths / results.length) / 100 : null,
        lowestPercentage,
        highestPercentage
    };
}

module.exports = { calculateQuizStatistics };
