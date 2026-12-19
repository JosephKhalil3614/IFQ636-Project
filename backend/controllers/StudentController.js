const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const {recordSubmittedAttempt} = require('../services/quizResultService');


//Retrieves all published quizzes for students to view and attempt.
const RetrieveCurrentQuizzes = async (req, res) => { 
    try {
        if (!req.user || req.user.role !== 'student') {
            return res.status(403).json({
                message: 'Access denied. Only students can access this page.'
            });
        }
        const availableQuizzes = await Quiz.find({
            isPublished: true
        }).select('quizTitle quizDescription settings');

        return res.status(200).json({
            quizzes: availableQuizzes
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Server error'
        });
    }
};


// Retrieves a specific quiz by its ID, including the questions and settings, for a student to attempt.
const RetrieveQuiz = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'student') {
            return res.status(403).json({
                message: 'Access denied. Students only.'
            });
        }

        const { quizId } = req.params;

        if (!/^[a-fA-F0-9]{24}$/.test(quizId)) {
            return res.status(400).json({
                message: 'Invalid quiz ID'
            });
        }

        const quiz = await Quiz.findOne({
            _id: quizId,
            isPublished: true
        }).select('quizTitle quizDescription settings');

        if (!quiz) {
            return res.status(404).json({
                message: 'Quiz not found or unavailable'
            });
        }

        return res.status(200).json({
            quiz
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Server error'
        });
    }
};

// Starts a new quiz attempt for a student, ensuring they haven't exceeded the maximum attempts and that no ongoing attempt exists.
const StartQuizAttempt = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'student') {
            return res.status(403).json({
                message: 'Access denied. Students only.' 
            });
        }

        const { quizId } = req.params;
        const studentId = req.user.id;

        if (!/^[a-fA-F0-9]{24}$/.test(quizId)) {
            return res.status(400).json({
                message: 'Invalid quiz ID'
            });
        }

        const quiz = await Quiz.findOne({
            _id: quizId,
            isPublished: true
        });

        if (!quiz) {
         return res.status(404).json({
          message: 'Quiz not found or unavailable'
            });
        }

        const existingAttempt = await QuizAttempt.findOne({
            quizId,
            studentId,
            status: 'in_progress'
        });

        if (existingAttempt) {
            return res.status(400).json({
                message: 'You already have an ongoing attempt for this quiz.'
            });
        }


            const attemptCount = await QuizAttempt.countDocuments({
                studentId,
                quizId,
            });

            if (attemptCount >= quiz.settings.MaximumAttempts) {
                return res.status(400).json({
                    message: 'You have reached the maximum number of attempts for this quiz.'
                });
            }

            const newAttempt = await QuizAttempt.create({
                studentId,
                quizId,
                quizSnapshot: quiz.toObject()
            });

            const questions = quiz.questionText.map(question => ({
                questionId: question._id,
                questionText: question.questionText,
                options: question.options,
            }));


            return res.status(201).json({
                message: 'Quiz attempt started successfully.',
                attemptId: newAttempt._id,
                status: newAttempt.status,
                startedAt: newAttempt.startedAt,
                quizTitle: quiz.quizTitle,
                quizDescription: quiz.quizDescription,
                questions
            });

         } catch (error) {

            if (error.code === 11000) {
                return res.status(409).json({
                    message: 'An active attempt already exists'
                });
            }

            return res.status(500).json({
                message: 'Server error'
            });
        }
};



const SaveAnswer = async (req, res) => {
    try {

        if (!req.user || req.user.role !== 'student') {
            return res.status(403).json({
                message: 'Access denied. Students only.'
            });
        }

        const { attemptId } = req.params;
        const { questionId, selectedOptionIndex } = req.body || {};
        const studentId = req.user.id;

        if (!/^[a-fA-F0-9]{24}$/.test(attemptId) ||
            typeof questionId !== 'string' ||
            !/^[a-fA-F0-9]{24}$/.test(questionId)) {

            return res.status(400).json({
                message: 'Invalid attempt or question ID'
            });
        }
        if (selectedOptionIndex !== null &&
            (!Number.isInteger(selectedOptionIndex) ||
                selectedOptionIndex < 0 ||
                selectedOptionIndex > 3)) {

            return res.status(400).json({
                message: 'Invalid answer option'
            });
        }
        const attempt = await QuizAttempt.findOne({
            _id: attemptId,
            studentId
        }).select('+quizSnapshot');

        if (!attempt) {
            return res.status(404).json({
                message: 'Quiz attempt not found'
            });
        }

        if (attempt.status !== 'in_progress') {
            return res.status(409).json({
                message: 'This quiz attempt is no longer active'
            });
        }
        const question = attempt.quizSnapshot.questionText.find(
            q => String(q._id) === questionId.toLowerCase()
        );

        if (!question) {
            return res.status(400).json({
                message: 'Question does not belong to this quiz'
            });
        }
        const existingAnswer = attempt.answers.find(
            answer => String(answer.questionId) === String(question._id)
        );
        if (existingAnswer) {

            existingAnswer.selectedOptionIndex = selectedOptionIndex;

        } else {

            attempt.answers.push({
                questionId: question._id,
                selectedOptionIndex
            });

        }
        await attempt.save();

        return res.status(200).json({
            message: 'Answer saved successfully',
            attemptId: attempt._id,
            answer: {
                questionId: question._id,
                selectedOptionIndex
            }
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};

const SubmitQuizAttempt = async (req, res) => { 

    try {
         if (!req.user || req.user.role !== 'student') {
            return res.status(403).json({
                message: 'Access denied. Students only.'
            });
        }

    const { attemptId } = req.params;
    const studentId = req.user.id;

    if (!/^[a-fA-F0-9]{24}$/.test(attemptId)) {
        return res.status(400).json({
            message: 'Invalid attempt ID'
        });

    }

    const attempt = await QuizAttempt.findOne({
        _id: attemptId,
        studentId
    }).select('+quizSnapshot');


    if (!attempt) {
        return res.status(404).json({
            message: 'Quiz attempt not found'
        });
    }

    if (attempt.status == 'in_progress') {


        attempt.status = 'submitted';
        attempt.submittedAt = new Date();
        await attempt.save();
    }

    else if (attempt.status !== 'submitted') {

        return res.status(409).json({
            message: 'This quiz attempt is no longer active'
        });
    }

    const result = await recordSubmittedAttempt(attempt, attempt.quizSnapshot);

    return res.status(200).json({
        message: 'Quiz attempt submitted successfully',
        attemptId: attempt._id,
        resultId: result._id,
        status: attempt.status,
        submittedAt: attempt.submittedAt

    });
}
    catch (error) {
        console.error(error);

        if (error.name === 'VersionError') {
            return res.status(409).json({
                message: 'Conflicting version detected. Please retry submission'

            });

        }
        return res.status(500).json({
            message: 'Server error'
        });
    }
};


const RetrieveQuizAttempt = async (req, res) => {
    try {
        if (!req.user || req.user.role !== 'student') {
            return res.status(403).json({
                message: 'Access denied. Students only.'
            });
        }

        const {attemptId} = req.params;
        const studentId = req.user.id;

        if (!/^[a-fA-F0-9]{24}$/.test(attemptId)) {
            return res.status(400).json({
                message: 'Invalid attempt ID'
            });
        }

        const attempt = await QuizAttempt.findOne({
            _id: attemptId,
            studentId
        }).select('+quizSnapshot');

        if (!attempt) {
            return res.status(404).json({
                message: 'Quiz attempt not found'
            });
        }

        const questions = attempt.quizSnapshot.questionText.map((question) => ({
            questionId: question._id,
            questionText: question.questionText,
            options: question.options
        }));

        const answers = attempt.answers.map((answer) => ({
            questionId: answer.questionId,
            selectedOptionIndex: answer.selectedOptionIndex
        }));

        return res.status(200).json({
            attemptId: attempt._id,
            quizId: attempt.quizSnapshot._id,
            quizTitle: attempt.quizSnapshot.quizTitle,
            status: attempt.status,
            startedAt: attempt.startedAt,
            submittedAt: attempt.submittedAt,
            questions,
            answers
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Server error'
        });
    }
};


    module.exports = {
        RetrieveCurrentQuizzes,
        RetrieveQuiz,
        RetrieveQuizAttempt,
        StartQuizAttempt,
        SaveAnswer,
        SubmitQuizAttempt,
    };