import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import TeacherSidebar from '../components/TeacherSidebar';
import { useAuth } from '../context/AuthContext';
import { getQuizStatistics } from '../services/quizService';

function PerformanceSummary({ statistics }) {
    const metrics = [
        ['Attempts', statistics.totalAttempts],
        ['Students', statistics.uniqueStudents],
        ['Average score', statistics.averagePercentage + '%'],
        ['Highest score', statistics.highestPercentage + '%'],
        ['Lowest score', statistics.lowestPercentage + '%']
    ];

    return (
        <>
            <p className="mt-2 text-gray-600">
                Each submitted attempt counts equally, including repeat attempts.
            </p>
            <dl className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 my-6">
                {metrics.map(([label, value]) => (
                    <div key={label} className="bg-white rounded-xl shadow-sm p-5">
                        <dt className="text-sm text-gray-600">{label}</dt>
                        <dd className="text-2xl font-bold text-[#173D35] mt-1 tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>

            <section className="bg-white rounded-xl shadow-sm p-5 sm:p-6">
                <h2 className="text-xl font-semibold text-[#173D35]">Question breakdown</h2>
                <p className="mt-2 text-sm text-gray-600">
                    Accuracy includes unanswered questions. Each row counts only attempts that included that question.
                </p>
                <div className="overflow-x-auto mt-4">
                    <table className="w-full text-sm text-right tabular-nums">
                        <caption className="sr-only">Response counts and accuracy by question</caption>
                        <thead className="text-gray-600 bg-gray-50">
                            <tr>
                                <th scope="col" className="p-3 text-left">Question</th>
                                {['Attempts', 'Correct', 'Incorrect', 'Unanswered', 'Accuracy'].map(label => (
                                    <th key={label} scope="col" className="p-3">{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {statistics.questions.map(q => (
                                <tr key={q.questionId + ':' + q.questionText}>
                                    <th scope="row" className="p-3 text-left font-normal min-w-[13rem] break-words">
                                        <span className="block font-semibold text-[#3D6B58] mb-1">
                                            {q.questionNumber ? 'Question ' + q.questionNumber : 'Earlier version'}
                                        </span>
                                        {q.questionText}
                                    </th>
                                    <td className="p-3">{q.attempts}</td>
                                    <td className="p-3">{q.correct}</td>
                                    <td className="p-3">{q.incorrect}</td>
                                    <td className="p-3">{q.unanswered}</td>
                                    <td className="p-3 font-semibold text-[#173D35]">
                                        {q.accuracy}%
                                        <div aria-hidden="true" className="mt-1 h-2 min-w-[5rem] bg-gray-100 rounded-full">
                                            <div className="h-full bg-[#3D6B58] rounded-full" style={{ width: q.accuracy + '%' }} />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}

export default function QuizStatistics() {
    const { id } = useParams();
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setError('');
        setData(null);
        getQuizStatistics(id, user.token, controller.signal)
            .then(response => {
                if (!controller.signal.aborted) setData(response);
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setError(err.response?.data?.message || 'Unable to load quiz statistics.');
                }
            });
        return () => controller.abort();
    }, [id, user.token, reload]);

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
            <div className="hidden md:flex"><TeacherSidebar /></div>
            <main className="flex-1 min-w-0 p-4 sm:p-8">
                <Link to="/quizzes" className="text-[#3D6B58] font-medium">Back to My Quizzes</Link>
                <h1 className="mt-6 text-3xl font-bold text-[#173D35]">Quiz performance</h1>
                {error && (
                    <div role="alert" className="mt-6">
                        <p className="text-red-700">{error}</p>
                        <button onClick={() => setReload(value => value + 1)} className="mt-3 underline">
                            Try again
                        </button>
                    </div>
                )}
                {!error && !data && <p role="status" className="mt-6">Loading statistics…</p>}
                {data && (
                    <>
                        <Link to={`/quizzes/${id}`} className="inline-block mt-3 text-lg text-[#3D6B58] underline break-words">
                            {data.quizTitle}
                        </Link>
                        {data.statistics.totalAttempts === 0 ? (
                            <p className="mt-6 p-6 bg-white rounded-xl shadow-sm" role="status">
                                No results yet. Performance will appear when students submit this quiz.
                            </p>
                        ) : <PerformanceSummary statistics={data.statistics} />}
                    </>
                )}
            </main>
        </div>
    );
}
