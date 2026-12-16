const Quiz = require('../models/Quiz');

/**
 * Repository Pattern
 * Encapsulates quiz persistence operations and separates
 * database access from HTTP controller responsibilities.
 */
class QuizRepository {
    #model;

    constructor(model = Quiz) {
        this.#model = model;
    }

    async create(data, teacherId) {
        const quiz = new this.#model({
            ...data,
            createdBy: teacherId
        });

        await quiz.save();
        return quiz;
    }

    async findAllByTeacher(teacherId) {
        return this.#model.find({
            createdBy: teacherId
        }).sort({ _id: -1 });
    }

    async findByIdAndTeacher(quizId, teacherId) {
        return this.#model.findOne({
            _id: quizId,
            createdBy: teacherId
        });
    }

    async update(quizId, teacherId, data) {
        // Prevent modifications to quiz ownership.
        const {
            quizTitle,
            quizDescription,
            questionText,
            settings
        } = data;

        return this.#model.findOneAndUpdate(
            {
                _id: quizId,
                createdBy: teacherId
            },
            {
                $set: {
                    quizTitle,
                    quizDescription,
                    questionText,
                    settings
                }
            },
            {
                new: true,
                runValidators: true
            }
        );
    }

    async delete(quizId, teacherId) {
        return this.#model.findOneAndDelete({
            _id: quizId,
            createdBy: teacherId
        });
    }
}

module.exports = QuizRepository;
