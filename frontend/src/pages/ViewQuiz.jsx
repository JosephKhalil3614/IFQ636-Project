
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TeacherSidebar from '../components/TeacherSidebar';
import { getQuiz } from '../services/quizService';

const ViewQuiz = () => {
    const { id } = useParams();
    const { user } = useAuth();

    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const token = user?.token;

    useEffect(() => {
        const loadQuiz = async () => {
            setLoading(true);
            setError('');
            setQuiz(null);

            try {
                const data = await getQuiz(id, token);
                setQuiz(data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to retrieve quiz.'
                );
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            loadQuiz();
        }
    }, [id, token]);

    return (
        <div className="min-h-screen bg-gray-100 flex">
            <TeacherSidebar />

            <main className="flex-1 min-w-0 p-8">
                <Link
                    to="/quizzes"
                    className="text-[#3D6B58] font-medium"
                >
                    Back to My Quizzes
                </Link>

                {loading && <p className="mt-6">Loading quiz...</p>}

                {error && (
                    <p role="alert" className="text-red-700 mt-6">
                        {error}
                    </p>
                )}

                {!loading && quiz && (
                    <>
                        <section className="bg-white rounded-xl shadow-sm p-6 mt-6 mb-6">
                            <h1 className="text-3xl font-bold text-[#173D35]">
                                {quiz.quizTitle}
                            </h1>

                            <p className="text-gray-600 mt-3">
                                {quiz.quizDescription}
                            </p>

                            <div className="mt-4 space-y-1 text-gray-600">
                                <p>
                                    Questions: {quiz.questionText.length}
                                </p>
                                <p>
                                    Time limit: {quiz.settings.TimeLimit} minutes
                                </p>
                                <p>
                                    Maximum attempts: {quiz.settings.MaximumAttempts}
                                </p>
                            </div>

                            <Link
                                to={`/quizzes/${id}/edit`}
                                className="inline-block bg-[#3D6B58] text-white px-5 py-3 rounded-lg mt-5"
                            >
                                Edit Quiz
                            </Link>
                            <Link
                                to={`/quizzes/${id}/statistics`}
                                className="inline-block text-[#173D35] bg-green-50 px-5 py-3 rounded-lg mt-5 ml-3"
                            >
                                View Performance
                            </Link>
                        </section>

                        {quiz.questionText.map((question, index) => (
                            <section
                                key={question._id || index}
                                className="bg-white rounded-xl shadow-sm p-6 mb-5"
                            >
                                <h2 className="font-semibold text-xl mb-4">
                                    Question {index + 1}
                                </h2>

                                <p className="mb-4">
                                    {question.questionText}
                                </p>

                                {question.options.map((option, optionIndex) => (
                                    <div
                                        key={optionIndex}
                                        className={`p-3 rounded-lg mb-2 border ${
                                            optionIndex === question.correctAnswer
                                                ? 'bg-green-50 border-green-500'
                                                : 'bg-gray-50'
                                        }`}
                                    >
                                        {String.fromCharCode(65 + optionIndex)}.
                                        {' '}{option}

                                        {optionIndex === question.correctAnswer && (
                                            <span className="block text-green-700 text-sm font-semibold mt-1">
                                                Correct Answer
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </section>
                        ))}
                    </>
                )}
            </main>
        </div>
    );
};

export default ViewQuiz;
