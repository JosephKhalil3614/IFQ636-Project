
import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errorMessage } from '../services/studentService';
import { useAuth } from '../context/AuthContext';
import {
    useStudentApi,
    useStudentResource,
    StudentPage,
    Notice,
    Status,
    attemptSummary,
    dateLabel
} from '../components/StudentUI';
export default function StudentDashboard() {
    const { user } = useAuth();
    const api = useStudentApi();
    const [search, setSearch] = useState('');
    const load = useCallback(async () => {
    const quizzes = await api.getQuizzes();
    const attempts = await api.getAttempts();
        return {
            quizzes: quizzes.quizzes,
            attempts: attempts.attempts
        };
    }, [api]);
    const { data, loading, error, reload } = useStudentResource(load);
    const quizzes = data?.quizzes || [];
    const attempts = data?.attempts || [];
    const visibleQuizzes = quizzes.filter(quiz => quiz.quizTitle.toLowerCase().includes(search.toLowerCase())
    );
    const activeCount = attempts.filter(
        attempt => attempt.status === 'in_progress'
    ).length;

    const navigate = useNavigate();
    const [startingQuizId, setStartingQuizId] = useState(false);
    const [startingQuizError, setStartingQuizError] = useState('');




    const handleStartQuiz = async (quizId) => {
        if (startingQuizId) return; // Prevent multiple starts

        try {
            setStartingQuizId(quizId);
            setStartingQuizError('');

            const response = await api.startAttempt(quizId);
            navigate(`/student/attempts/${response.attemptId}`);
        } catch (error) {
            setStartingQuizError(errorMessage(error));
        } finally {
            setStartingQuizId(false);
        }
    };

    const completedCount = new Set(
        attempts.filter(attempt => attempt.status === 'submitted') .map(attempt => String(attempt.quizId))
    ).size;
    return (
        <StudentPage title={`Welcome, ${user?.name || 'Student'}`}>
            <Notice message={loading ? 'Loading quizzes...' : ''} />
            <Notice message={error} error onRetry={reload} />
            <Notice message={startingQuizError} error />
            {data && <>
                <div className="student-stats">
                    <div>
                        <span>Available quizzes</span>
                        <strong>{quizzes.length}</strong>
                    </div>
                    <div>
                        <span>In progress</span>
                        <strong>{activeCount}</strong>
                    </div>
                    <div>
                        <span>Quizzes submitted</span>
                        <strong>{completedCount}</strong>
                    </div>
                </div>
                <div className="student-section-heading">
                    <h2>Available Quizzes</h2>
                    <input
                        className="student-search"
                        placeholder="Search quizzes"
                        aria-label="Search quizzes"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <div className="student-grid">
                    {visibleQuizzes.map(quiz => {
                        const summary = attemptSummary(quiz, attempts);
                        return (
                            <article className="student-card" key={quiz._id}>
                            <Status status={summary.status} />
                            <h3>{quiz.quizTitle}</h3>
                            <p>{quiz.quizDescription}</p>
                            <p className="student-meta">
                            Attempts used: {summary.matching.length}
                            {' / '}
                            {summary.maximum || 'Unknown'}
                            </p>
                            <div className="student-actions">
                                    {summary.active && (
                                        <button
                                        className="student-button"
                                        disabled={Boolean(startingQuizId)}
                                        onClick={() => handleStartQuiz(quiz._id)}>
                                         {summary.submitted ? 'Retake quiz' : 'Start quiz'} 
                                         </button>
                                    )}
                                    {!summary.active && summary.remaining !== 0 && (
                                        <Link
                                            className="student-button"
                                            to={`/student/quizzes/${quiz._id}`}
                                        >
                                            {summary.submitted ? 'Retake quiz' : 'View quiz'}
                                        </Link>
                                    )}
                                    {!summary.active && summary.remaining === 0 && (
                                        <p>No attempts remaining</p>
                                    )}
                                    {summary.submitted && (
                                        <Link
                                            className="student-button secondary"
                                            to={`/student/results/${summary.submitted._id}`}
                                        >
                                            View result
                                        </Link>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
                {visibleQuizzes.length === 0 && (
                    <p>No quizzes available.</p>
                )}
                <section className="student-section">
                    <h2>Quiz Attempts</h2>
                    <div className="student-card">
                        {attempts.length === 0 && (
                            <p>No attempts yet.</p>
                        )}
                        {attempts.map(attempt => {
                            const quiz = quizzes.find(
                                q => String(q._id) === String(attempt.quizId)
                            );
                        return (
                            <div className="student-list-row" key={attempt._id}>
                                <div>
                                     <strong>
                                         {quiz?.quizTitle || 'Quiz attempt'}
                                    </strong>
                                     <p>{dateLabel(attempt.startedAt)}</p>
                                    </div>
                                    <Status status={attempt.status} />
                                    <Link to={
                                        attempt.status === 'submitted'
                                            ? `/student/results/${attempt._id}`
                                            : `/student/attempts/${attempt._id}`
                                    }>
                                        {attempt.status === 'submitted'
                                            ? 'View result'
                                            : 'Resume quiz'}
                                    </Link>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </>}
        </StudentPage>
    );
}
