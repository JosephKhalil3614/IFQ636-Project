import { useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import {
    StudentPage,
    Notice,
    Status,
    useStudentApi,
    useStudentResource
} from '../components/StudentUI';
import { errorMessage } from '../services/studentService';
export default function AttemptQuiz() {
    const { attemptId } = useParams();
    const navigate = useNavigate();
    const api = useStudentApi();
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');
    const load = useCallback(
        () => api.getAttempt(attemptId),
        [api, attemptId]
    );
    const { data: attempt, loading, error, reload } =
        useStudentResource(load);
    const saveAnswer = async (questionId, optionIndex) => {
        if (busy || loading) return;
        try {
            setBusy(true);
            setActionError('');
            await api.saveAnswer(attemptId, questionId, optionIndex);
            reload();
        } catch (error) {
            setActionError(errorMessage(error));
        } finally {
            setBusy(false);
        }
    };
    const submitQuiz = async () => {
        if (busy || loading) return;
        if (attempt.status === 'in_progress' &&
            !window.confirm('Submit quiz?')) return;
        try {
        setBusy(true);
        setActionError('');
        await api.submitAttempt(attemptId);
        navigate('/student/results');
    } catch (error) {
        setActionError(errorMessage(error));
        reload();
    } finally {
        setBusy(false);
    }
};
    return (
        <StudentPage
            title={attempt?.quizTitle || 'Quiz Attempt'}
            back={{ to: '/student', label: 'Back to dashboard' }}>
            <Notice message={loading ? 'Loading quiz...' : ''} />
            <Notice message={error} error onRetry={reload} />
            <Notice message={actionError} error />
            {attempt && (
                <>
            <Status status={attempt.status} />
                        <p>
                        {attempt.answers.filter(
                            a => Number.isInteger(a.selectedOptionIndex)
                        ).length} / {attempt.questions.length} answered
                    </p>
                    {attempt.questions.map((question, index) => (
                        <fieldset
                            className="student-card"
                            key={question.questionId}
                            disabled={busy || loading || attempt.status !== 'in_progress'}>
                            <h3>{index + 1}. {question.questionText}</h3>
                            {question.options.map((option, optionIndex) => (
                                <label className="student-option" key={optionIndex}>
                                <input 
                                type="radio" 
                                name={question.questionId} 
                                checked={attempt.answers.some( a => a.questionId === question.questionId && a.selectedOptionIndex === optionIndex
                                        )}
                                        onChange={() => saveAnswer(
                                            question.questionId, optionIndex
                                        )}
                                    />
                                    {option}
                                </label>
                            ))}
                        </fieldset>
                    ))}
                    <button
                        className="student-button"
                        disabled={busy || loading}
                        onClick={submitQuiz}>
                        {attempt.status === 'submitted'
                            ? 'Retrieve result'
                            : 'Submit quiz'}
                    </button>
                </>
            )}
        </StudentPage>
    );
}