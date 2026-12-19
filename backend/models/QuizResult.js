const mongoose = require('mongoose');
const { Schema } = mongoose;

const questionResultSchema = new Schema({
    questionId: { type: Schema.Types.ObjectId, required: true },
    questionText: { type: String, required: true },
    selectedOptionIndex: { type: Number, default: null, enum: [0, 1, 2, 3, null] },
    selectedAnswer: { type: String, default: null },
    isCorrect: { type: Boolean, required: true },
    marksAwarded: { type: Number, required: true, min: 0 },
    maxMarks: { type: Number, required: true, min: 0 }
}, { _id: false });

const quizResultSchema = new Schema({
    // One immutable result per attempt. MongoDB enforces uniqueness even on concurrent retries.
    _id: { type: Schema.Types.ObjectId, required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    quizId: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
    quizTitle: { type: String, required: true },
    submittedAt: { type: Date, required: true },
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, required: true, min: 1 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    correctCount: { type: Number, required: true, min: 0 },
    incorrectCount: { type: Number, required: true, min: 0 },
    unansweredCount: { type: Number, required: true, min: 0 },
    questionResults: { type: [questionResultSchema], validate: questions => questions.length > 0 }
}, { versionKey: false });

quizResultSchema.index({ studentId: 1, submittedAt: -1, _id: -1 });
quizResultSchema.index({ quizId: 1 });

module.exports = mongoose.model('QuizResult', quizResultSchema);
