const mongoose = require('mongoose');
const Quiz = require('./Quiz');

const answerSchema = new mongoose.Schema({
    questionId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    selectedOptionIndex: {
        type: Number,
        default: null,
        min: 0,
        max: 3,
        validate: {
            validator: value =>
                value === null || Number.isInteger(value),
            message: 'Answer must be an integer between 0 and 3'
        }
    }
}, { _id: false });

const quizAttemptSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },

    quizId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quiz',
        required: true
    },

    status: {
        type: String,
        enum: ['in_progress', 'submitted'],
        default: 'in_progress'
    },

    answers: {
        type: [answerSchema],
        default: [],
        validate: {
            validator: function (answers) {
                const questionIds = answers.map(
                    answer => String(answer.questionId)
                );

                return new Set(questionIds).size === questionIds.length;
            },
            message: 'Only one answer per question is allowed'
        }
    },

    startedAt: {
        type: Date,
        default: Date.now
    },

    submittedAt: {
        type: Date,
        default: null,
        required: function () {
            return this.status === 'submitted';
        }
    },

    quizSnapshot: {
        type: Quiz.schema,
        required: true,
        select: false
    }
}, { optimisticConcurrency: true });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
