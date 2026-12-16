
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TeacherSidebar from '../components/TeacherSidebar';
import {
    getQuizzes,
    deleteQuiz
} from '../services/quizService';

const Quizzes = () => {
    const { user } = useAuth();

    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [search, setSearch] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const token = user?.token;

    useEffect(() => {
        const loadQuizzes = async () => {
            try {
                const data = await getQuizzes(token);
                setQuizzes(data);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to retrieve quizzes.'
                );
            } finally {
                setLoading(false);
            }
        };

        if (token) {
            loadQuizzes();
        }
    }, [token]);

    const handleDelete = async (quiz) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${quiz.quizTitle}"? This cannot be undone.`
        );

        if (!confirmed) return;

        setDeletingId(quiz._id);
        setError('');
        setMessage('');

        try {
            await deleteQuiz(quiz._id, token);

            setQuizzes(previous =>
                previous.filter(item => item._id !== quiz._id)
            );

            setMessage('Quiz deleted successfully.');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to delete quiz.'
            );
        } finally {
            setDeletingId(null);
        }
    };

    const filteredQuizzes = quizzes.filter(quiz =>
        `${quiz.quizTitle} ${quiz.quizDescription}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-gray-100 flex">
            <TeacherSidebar />

            <main className="flex-1 min-w-0 p-8">
                <div className="flex justify-between items-center flex-wrap gap-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-[#173D35]">
                            My Quizzes
                        </h1>

                        <p className="text-gray-600 mt-2">
                            View, edit and manage your quizzes.
                        </p>
                    </div>

                    <Link
                        to="/create-quiz"
                        className="bg-[#3D6B58] text-white px-5 py-3 rounded-lg"
                    >
                        + Create Quiz
                    </Link>
                </div>

                <input
                    type="search"
                    aria-label="Search quizzes"
                    placeholder="Search quizzes..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full border rounded-lg p-3 mb-6"
                />

                {loading && <p>Loading quizzes...</p>}

                {error && (
                    <p role="alert" className="text-red-700 mb-4">
                        {error}
                    </p>
                )}

                {message && (
                    <p role="status" className="text-green-700 mb-4">
                        {message}
                    </p>
                )}

                {!loading && !error && filteredQuizzes.length === 0 && (
                    <div className="bg-white p-8 rounded-xl text-center">
                        <p className="text-gray-600">
                            {search
                                ? 'No matching quizzes found.'
                                : 'You have not created any quizzes yet.'}
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {filteredQuizzes.map(quiz => (
                        <article
                            key={quiz._id}
                            className="bg-white rounded-xl shadow-sm p-6"
                        >
                            <h2 className="text-xl font-semibold text-[#173D35]">
                                {quiz.quizTitle}
                            </h2>

                            <p className="text-gray-600 mt-2 mb-4 break-words">
                                {quiz.quizDescription}
                            </p>

                            <div className="text-sm text-gray-500 space-y-1 mb-5">
                                <p>
                                    Questions: {quiz.questionText?.length || 0}
                                </p>
                                <p>
                                    Time limit: {quiz.settings?.TimeLimit} minutes
                                </p>
                                <p>
                                    Maximum attempts: {quiz.settings?.MaximumAttempts}
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Link
                                    to={`/quizzes/${quiz._id}`}
                                    className="bg-gray-100 text-[#173D35] px-4 py-2 rounded-lg"
                                >
                                    View
                                </Link>

                                <Link
                                    to={`/quizzes/${quiz._id}/statistics`}
                                    className="bg-green-50 text-[#173D35] px-4 py-2 rounded-lg"
                                >
                                    Performance
                                </Link>

                                <Link
                                    to={`/quizzes/${quiz._id}/edit`}
                                    className="bg-[#3D6B58] text-white px-4 py-2 rounded-lg"
                                >
                                    Edit
                                </Link>

                                <button
                                    onClick={() => handleDelete(quiz)}
                                    disabled={deletingId !== null}
                                    className="bg-red-100 text-red-700 px-4 py-2 rounded-lg disabled:opacity-50"
                                >
                                    {deletingId === quiz._id
                                        ? 'Deleting...'
                                        : 'Delete'}
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            </main>
        </div>
    );
};

export default Quizzes;
