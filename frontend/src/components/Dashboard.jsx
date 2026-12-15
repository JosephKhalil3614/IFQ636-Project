
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TeacherSidebar from './TeacherSidebar';
import { getQuizzes } from '../services/quizService';

const Dashboard = () => {
    const { user } = useAuth();

    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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

    const totalQuestions = quizzes.reduce(
        (total, quiz) =>
            total + (quiz.questionText?.length || 0),
        0
    );

    const averageQuestions = quizzes.length
        ? (totalQuestions / quizzes.length).toFixed(1)
        : '0';

    const statistics = [
        {
            label: 'Total Quizzes',
            value: quizzes.length
        },
        {
            label: 'Total Questions',
            value: totalQuestions
        },
        {
            label: 'Average Questions per Quiz',
            value: averageQuestions
        }
    ];

    return (
        <div className="min-h-screen bg-gray-100 flex">
            <TeacherSidebar />

            <main className="flex-1 min-w-0 p-8">
                <h1 className="text-3xl font-bold text-[#173D35]">
                    Teacher Dashboard
                </h1>

                <p className="text-gray-600 mt-2 mb-8">
                    Welcome back, {user?.name || 'Teacher'}.
                    Manage your quizzes and assessments.
                </p>

                {loading && <p>Loading dashboard...</p>}

                {error && (
                    <p role="alert" className="text-red-700 mb-4">
                        {error}
                    </p>
                )}

                {!loading && !error && (
                    <>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
                            {statistics.map(stat => (
                                <div
                                    key={stat.label}
                                    className="bg-white rounded-xl shadow-sm p-6"
                                >
                                    <p className="text-gray-600">
                                        {stat.label}
                                    </p>

                                    <p className="text-4xl font-bold text-[#173D35] mt-3">
                                        {stat.value}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-wrap gap-3 mb-8">
                            <Link
                                to="/create-quiz"
                                className="bg-[#3D6B58] text-white px-5 py-3 rounded-lg"
                            >
                                + Create New Quiz
                            </Link>

                            <Link
                                to="/quizzes"
                                className="bg-white border px-5 py-3 rounded-lg text-[#173D35]"
                            >
                                Manage Quizzes
                            </Link>
                        </div>

                        <section className="bg-white rounded-xl shadow-sm p-6">
                            <h2 className="text-xl font-semibold text-[#173D35] mb-4">
                                Recent Quizzes
                            </h2>

                            {quizzes.length === 0 ? (
                                <p className="text-gray-500">
                                    You have not created any quizzes yet.
                                </p>
                            ) : (
                                quizzes.slice(0, 5).map(quiz => (
                                    <div
                                        key={quiz._id}
                                        className="border-b py-4 flex justify-between items-center gap-4"
                                    >
                                        <div>
                                            <h3 className="font-semibold">
                                                {quiz.quizTitle}
                                            </h3>

                                            <p className="text-sm text-gray-500">
                                                {quiz.questionText?.length || 0} questions
                                            </p>
                                        </div>

                                        <Link
                                            to={`/quizzes/${quiz._id}`}
                                            className="text-[#3D6B58] font-medium"
                                        >
                                            View Quiz
                                        </Link>
                                    </div>
                                ))
                            )}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
};

export default Dashboard;
