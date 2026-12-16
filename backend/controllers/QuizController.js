
const mongoose = require('mongoose');
const QuizRepository = require('../repositories/QuizRepository');
const quizRepository = new QuizRepository();

// Check whether the authenticated user is a teacher.
const isTeacher = (req) => {
    return req.user && req.user.role === 'teacher';
};

// Validate quiz content before saving it to the database.
const validateQuiz = (data) => {
    const {
        quizTitle,
        quizDescription,
        questionText,
        settings
    } = data;

    if (
        typeof quizTitle !== 'string' ||
        !quizTitle.trim()
    ) {
        return 'Quiz title is required.';
    }

    if (
        typeof quizDescription !== 'string' ||
        !quizDescription.trim()
    ) {
        return 'Quiz description is required.';
    }

    if (!Array.isArray(questionText) || questionText.length === 0) {
        return 'At least one question is required.';
    }

    for (const question of questionText) {
        if (
            !question ||
            typeof question.questionText !== 'string' ||
            !question.questionText.trim()
        ) {
            return 'Every question must contain question text.';
        }

        if (
            !Array.isArray(question.options) ||
            question.options.length !== 4 ||
            question.options.some(
                option =>
                    typeof option !== 'string' ||
                    !option.trim()
            )
        ) {
            return 'Each question must contain four answer options.';
        }

        if (
            !Number.isInteger(question.correctAnswer) ||
            question.correctAnswer < 0 ||
            question.correctAnswer > 3
        ) {
            return 'Each question must have a valid correct answer.';
        }
    }

    if (
        !settings ||
        !Number.isInteger(settings.TimeLimit) ||
        settings.TimeLimit < 1 ||
        !Number.isInteger(settings.MaximumAttempts) ||
        settings.MaximumAttempts < 1
    ) {
        return 'Time limit and maximum attempts must be positive integers.';
    }

    return null;
};

// Only allow supported quiz fields to be saved or updated.
const getQuizData = (body) => ({
    quizTitle: body.quizTitle,
    quizDescription: body.quizDescription,
    questionText: body.questionText,
    settings: body.settings
});

// CREATE: Create a new quiz.
const createQuiz = async (req, res) => {
    try {
        if (!isTeacher(req)) {
            return res.status(403).json({
                message: 'Access denied. Only teachers can create quizzes.'
            });
        }

        const data = getQuizData(req.body);
        const validationError = validateQuiz(data);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const quiz = await quizRepository.create(
            data,
            req.user.id
        );

        return res.status(201).json({
            message: 'Quiz created successfully',
            quiz
        });

    } catch (error) {
        console.error('Create quiz error:', error.message);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};

// READ: Retrieve all quizzes belonging to the teacher.
const RetrieveQuizzes = async (req, res) => {
    try {
        if (!isTeacher(req)) {
            return res.status(403).json({
                message: 'Access denied. Only teachers can access this page.'
            });
        }

        const storedQuizzes = await quizRepository.findAllByTeacher(
            req.user.id
        );

        return res.status(200).json({
            quizzes: storedQuizzes
        });

    } catch (error) {
        console.error('Retrieve quizzes error:', error.message);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};

// READ: Retrieve one quiz belonging to the teacher.
const getQuizById = async (req, res) => {
    try {
        if (!isTeacher(req)) {
            return res.status(403).json({
                message: 'Access denied. Only teachers can view quizzes.'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid quiz ID.'
            });
        }

        const quiz = await quizRepository.findByIdAndTeacher(
            req.params.id,
            req.user.id
        );

        if (!quiz) {
            return res.status(404).json({
                message: 'Quiz not found.'
            });
        }

        return res.status(200).json({ quiz });

    } catch (error) {
        console.error('Get quiz error:', error.message);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};

// UPDATE: Edit an existing quiz.
const updateQuiz = async (req, res) => {
    try {
        if (!isTeacher(req)) {
            return res.status(403).json({
                message: 'Access denied. Only teachers can edit quizzes.'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid quiz ID.'
            });
        }

        const data = getQuizData(req.body);
        const validationError = validateQuiz(data);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const quiz = await quizRepository.update(
            req.params.id,
            req.user.id,
            data
        );

        if (!quiz) {
            return res.status(404).json({
                message: 'Quiz not found.'
            });
        }

        return res.status(200).json({
            message: 'Quiz updated successfully',
            quiz
        });

    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Invalid quiz content.'
            });
        }

        console.error('Update quiz error:', error.message);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};

// DELETE: Delete a quiz belonging to the teacher.
const deleteQuiz = async (req, res) => {
    try {
        if (!isTeacher(req)) {
            return res.status(403).json({
                message: 'Access denied. Only teachers can delete quizzes.'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid quiz ID.'
            });
        }

        const quiz = await quizRepository.delete(
            req.params.id,
            req.user.id
        );

        if (!quiz) {
            return res.status(404).json({
                message: 'Quiz not found.'
            });
        }

        return res.status(200).json({
            message: 'Quiz deleted successfully'
        });

    } catch (error) {
        console.error('Delete quiz error:', error.message);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};

module.exports = {
    createQuiz,
    RetrieveQuizzes,
    getQuizById,
    updateQuiz,
    deleteQuiz
};
