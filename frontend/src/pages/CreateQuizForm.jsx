
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useParams } from 'react-router-dom';
import TeacherSidebar from '../components/TeacherSidebar';

import {
    createQuiz,
    getQuiz,
    updateQuiz
} from '../services/quizService';

const emptyQuestion = () => ({
    questionText: '',
    options: ['', '', '', ''],
    correctAnswer: 0
});

function CreateQuizForm() {
    const { user } = useAuth();
    const { id } = useParams();

    const token = user?.token;
    const isEditing = Boolean(id);

    const [quizTitle, setQuizTitle] = useState('');
    const [quizDescription, setQuizDescription] = useState('');
    const [questions, setQuestions] = useState([emptyQuestion()]);
    const [timeLimit, setTimeLimit] = useState(30);
    const [maximumAttempts, setMaximumAttempts] = useState(3);

    const [loading, setLoading] = useState(isEditing);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [responseMessage, setResponseMessage] = useState('');

    useEffect(() => {
        const loadQuiz = async () => {
            setLoading(true);
            setLoadError('');

            try {
                const quiz = await getQuiz(id, token);

                setQuizTitle(quiz.quizTitle);
                setQuizDescription(quiz.quizDescription);
                setQuestions(quiz.questionText);
                setTimeLimit(quiz.settings.TimeLimit);
                setMaximumAttempts(quiz.settings.MaximumAttempts);
            } catch (err) {
                setLoadError(
                    err.response?.data?.message ||
                    'Unable to load quiz.'
                );
            } finally {
                setLoading(false);
            }
        };

        if (isEditing && token) {
            loadQuiz();
        }
    }, [id, token, isEditing]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError('');
        setResponseMessage('');

        const quizData = {
            quizTitle: quizTitle.trim(),
            quizDescription: quizDescription.trim(),

            questionText: questions.map(question => ({
                ...(question._id ? { _id: question._id } : {}),
                questionText: question.questionText.trim(),
                options: question.options.map(option => option.trim()),
                correctAnswer: question.correctAnswer
            })),

            settings: {
                TimeLimit: Number(timeLimit),
                MaximumAttempts: Number(maximumAttempts)
            }
        };

        try {
            if (isEditing) {
                await updateQuiz(id, quizData, token);

                setResponseMessage('Quiz updated successfully!');
            } else {
                await createQuiz(quizData, token);

                setResponseMessage('Quiz submitted successfully!');
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Server is unavailable. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const addQuestion = () => {
        setQuestions(previous => [
            ...previous,
            emptyQuestion()
        ]);
    };

    const removeQuestion = (index) => {
        setQuestions(previous =>
            previous.length > 1
                ? previous.filter((_, i) => i !== index)
                : previous
        );
    };

    const updateQuestionText = (index, value) => {
        setQuestions(previous =>
            previous.map((question, i) =>
                i === index
                    ? { ...question, questionText: value }
                    : question
            )
        );
    };

    const updateOption = (questionIndex, optionIndex, value) => {
        setQuestions(previous =>
            previous.map((question, i) => {
                if (i !== questionIndex) return question;

                const options = [...question.options];
                options[optionIndex] = value;

                return { ...question, options };
            })
        );
    };

    const updateCorrectAnswer = (index, value) => {
        setQuestions(previous =>
            previous.map((question, i) =>
                i === index
                    ? { ...question, correctAnswer: value }
                    : question
            )
        );
    };

    return (
        <div className="min-h-screen bg-gray-100 flex">
            <TeacherSidebar />

            <main className="flex-1 min-w-0 p-8">
                <div className="max-w-3xl mx-auto">
                    <h1 className="text-3xl font-bold text-[#173D35] mb-6">
                        {isEditing ? 'Edit Quiz' : 'Quiz Designer'}
                    </h1>

                    {loading && <p>Loading quiz...</p>}

                    {loadError && (
                        <p role="alert" className="text-red-700">
                            {loadError}
                        </p>
                    )}

                    {!loading && !loadError && (
                        <form onSubmit={handleSubmit} className="space-y-6">

                            <section className="bg-white p-6 shadow-sm rounded-xl">
                                <h2 className="text-xl font-semibold mb-4">
                                    Quiz Details
                                </h2>

                                <label htmlFor="quiz-title" className="block mb-2">
                                    Quiz Title
                                </label>

                                <input
                                    id="quiz-title"
                                    type="text"
                                    value={quizTitle}
                                    onChange={e => setQuizTitle(e.target.value)}
                                    className="w-full border rounded-lg p-3 mb-4"
                                    required
                                />

                                <label htmlFor="quiz-description" className="block mb-2">
                                    Quiz Description
                                </label>

                                <textarea
                                    id="quiz-description"
                                    value={quizDescription}
                                    onChange={e => setQuizDescription(e.target.value)}
                                    className="w-full border rounded-lg p-3"
                                    required
                                />
                            </section>

                            <section className="bg-white p-6 shadow-sm rounded-xl">
                                <h2 className="text-xl font-semibold mb-4">
                                    Quiz Settings
                                </h2>

                                <label htmlFor="time-limit" className="block mb-2">
                                    Time Limit (minutes)
                                </label>

                                <input
                                    id="time-limit"
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={timeLimit}
                                    onChange={e => setTimeLimit(e.target.value)}
                                    className="w-full border rounded-lg p-3 mb-4"
                                    required
                                />

                                <label htmlFor="maximum-attempts" className="block mb-2">
                                    Maximum Attempts
                                </label>

                                <input
                                    id="maximum-attempts"
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={maximumAttempts}
                                    onChange={e => setMaximumAttempts(e.target.value)}
                                    className="w-full border rounded-lg p-3"
                                    required
                                />
                            </section>

                            {questions.map((question, index) => (
                                <section
                                    key={index}
                                    className="bg-white p-6 shadow-sm rounded-xl"
                                >
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-xl font-semibold">
                                            Question {index + 1}
                                        </h3>

                                        {questions.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeQuestion(index)}
                                                className="text-red-700 text-sm"
                                            >
                                                Remove Question
                                            </button>
                                        )}
                                    </div>

                                    <label htmlFor={`question-${index}`}>
                                        Question Text
                                    </label>

                                    <input
                                        id={`question-${index}`}
                                        type="text"
                                        value={question.questionText}
                                        onChange={e =>
                                            updateQuestionText(index, e.target.value)
                                        }
                                        className="w-full border rounded-lg p-3 mb-4"
                                        required
                                    />

                                    <h4 className="font-medium mb-2">
                                        Answer Options
                                    </h4>

                                    {question.options.map((option, optionIndex) => (
                                        <div key={optionIndex}>
                                            <label htmlFor={`option-${index}-${optionIndex}`}>
                                                Option {optionIndex + 1}
                                            </label>

                                            <input
                                                id={`option-${index}-${optionIndex}`}
                                                type="text"
                                                value={option}
                                                onChange={e =>
                                                    updateOption(
                                                        index,
                                                        optionIndex,
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full border rounded-lg p-3 mb-4"
                                                required
                                            />
                                        </div>
                                    ))}

                                    <label htmlFor={`answer-${index}`}>
                                        Correct Answer
                                    </label>

                                    <select
                                        id={`answer-${index}`}
                                        value={question.correctAnswer}
                                        onChange={e =>
                                            updateCorrectAnswer(
                                                index,
                                                Number(e.target.value)
                                            )
                                        }
                                        className="w-full border rounded-lg p-3"
                                    >
                                        {[0, 1, 2, 3].map(option => (
                                            <option key={option} value={option}>
                                                Option {option + 1}
                                            </option>
                                        ))}
                                    </select>
                                </section>
                            ))}

                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={addQuestion}
                                    className="bg-[#3D6B58] p-3 rounded-lg text-white"
                                >
                                    Add Question
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="bg-[#173D35] p-3 rounded-lg text-white disabled:opacity-50"
                                >
                                    {saving
                                        ? 'Saving...'
                                        : isEditing
                                            ? 'Update Quiz'
                                            : 'Save Quiz'}
                                </button>

                                <Link
                                    to="/quizzes"
                                    className="bg-white border p-3 rounded-lg"
                                >
                                    Back to My Quizzes
                                </Link>
                            </div>

                            {error && (
                                <p role="alert" className="text-red-700">
                                    {error}
                                </p>
                            )}

                            {responseMessage && (
                                <div role="status" className="text-green-700">
                                    <p>{responseMessage}</p>

                                    <Link
                                        to="/quizzes"
                                        className="underline mt-2 inline-block"
                                    >
                                        View My Quizzes
                                    </Link>
                                </div>
                            )}
                        </form>
                    )}
                </div>
            </main>
        </div>
    );
}

export default CreateQuizForm;
