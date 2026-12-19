import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage, studentApi } from '../services/studentService';
import '../student.css';

export function useStudentApi() {
    const { user } = useAuth();
    return useMemo(() => studentApi(user?.token), [user?.token]);
}
export function useStudentResource(loader) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [version, setVersion] = useState(0);
    const reload = useCallback(() => setVersion(v => v + 1), []);
    useEffect(() => {
        let active = true;
        setLoading(true);
        setData(null);
        setError('');
        loader().then(result => {
            if (active) setData(result);
        }).catch(err => {
            if (active) setError(errorMessage(err));
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [loader, version]);
    return { data, loading, error, reload };
}

export function StudentPage({ title, subtitle, children, back }) {
    return <main className="student-page">
        <div className="student-container">
            {back && <Link className="student-back" to={back.to}>{back.label}</Link>}
            <header className="student-header">
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </header>
            {children}
        </div>
    </main>;
}

export function Notice({ message, error = false, onRetry }) {
    if (!message) return null;
    return <div className={`student-notice ${error ? 'is-error' : ''}`} role={error ? 'alert' : 'status'}>
        <span>{message}</span>
        {onRetry && <button className="student-button secondary" onClick={onRetry}>Retry</button>}
    </div>;
}
export function Status({ status }) {
    const labels = { in_progress: 'In progress', submitted: 'Submitted', not_started: 'Not started' };
    return <span className={`student-status ${status}`}>{labels[status] || status}</span>;
}
export function dateLabel(value) {
    return value ? new Date(value).toLocaleString() : '—';
}
export function attemptSummary(quiz, attempts) {
    const matching = attempts.filter(a => String(a.quizId) === String(quiz._id));
    const active = matching.find(a => a.status === 'in_progress');
    const submitted = matching.find(a => a.status === 'submitted');
    const maximum = Number(quiz.settings?.MaximumAttempts);
    const remaining = Number.isInteger(maximum) && maximum > 0
        ? Math.max(0, maximum - matching.length) : null;
    return { matching, active, submitted, maximum, remaining,
        status: active ? 'in_progress' : submitted ? 'submitted' : 'not_started' };
}
