import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { StudentPage, Notice, dateLabel, useStudentApi, useStudentResource } from '../components/StudentUI';

export default function QuizResults() {
    const api = useStudentApi();
    const [page, setPage] = useState(1);
    const load = useCallback(() => api.getResults(page), [api, page]);
    const { data, loading, error, reload } = useStudentResource(load);
    return <StudentPage title="My results" subtitle="Review your scores and feedback from submitted quizzes." back={{ to: '/student', label: 'Back to dashboard' }}>
        <Notice message={loading ? 'Loading results…' : ''}/>
        <Notice message={error} error onRetry={reload}/>
        {data && <>
            <div className="student-card">
                {data.results.length === 0 && <p>No recorded results yet.</p>}
                {data.results.map(result => <div className="student-list-row" key={result._id}>
                    <div><strong>{result.quizTitle}</strong><p className="student-meta">{dateLabel(result.submittedAt)}</p></div>
                    <div className="student-result-score"><strong>{result.percentage}%</strong><p className="student-meta">{result.score} / {result.maxScore}</p></div>
                    <Link className="student-button secondary" to={`/student/results/${result._id}`}>View feedback</Link>
                </div>)}
            </div>
            <div className="student-actions">
                <button className="student-button secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {data.page}</span>
                <button className="student-button secondary" disabled={!data.hasMore} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
        </>}
    </StudentPage>;
}
