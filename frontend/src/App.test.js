import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import api from './axiosConfig';

jest.mock('./axiosConfig', () => ({ get: jest.fn() }));

describe('Teacher quiz performance page', () => {
    let root;
    let container;

    async function openPage(role = 'teacher') {
        window.history.replaceState({}, '', '/quizzes/abc/statistics');
        sessionStorage.setItem('quizlett_user', JSON.stringify({ role, token: 'test-token' }));
        container = document.createElement('div');
        root = createRoot(container);
        await act(async () => {
            root.render(<AuthProvider><App /></AuthProvider>);
        });
    }

    afterEach(() => {
        act(() => root.unmount());
        sessionStorage.clear();
        api.get.mockReset();
    });

    it('requests the selected quiz and renders a zero score with unanswered questions', async () => {
        api.get.mockResolvedValue({ data: {
            quizTitle: 'Geography',
            statistics: {
                totalAttempts: 1, uniqueStudents: 1, averagePercentage: 0,
                highestPercentage: 0, lowestPercentage: 0,
                questions: [{ questionId: 'q1', questionNumber: 1, questionText: 'Capital of Australia?',
                    attempts: 1, correct: 0, incorrect: 0, unanswered: 1, accuracy: 0 }]
            }
        } });
        await openPage();
        expect(api.get).toHaveBeenCalledWith('/api/quizzes/abc/statistics',
            expect.objectContaining({ headers: { Authorization: 'Bearer test-token' } }));
        expect(container.querySelector('main').textContent).toContain('Geography');
        expect(Array.from(container.querySelectorAll('dd'), el => el.textContent))
            .toEqual(['1', '1', '0%', '0%', '0%']);
        expect(Array.from(container.querySelectorAll('tbody td'), el => el.textContent))
            .toEqual(['1', '0', '0', '1', '0%']);
    });

    it('allows a failed request to be retried and shows an empty state without fabricated scores', async () => {
        api.get.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({
            data: { quizTitle: 'Geography', statistics: { totalAttempts: 0, questions: [] } }
        });
        await openPage();
        const alert = container.querySelector('[role="alert"]');
        await act(async () => alert.querySelector('button').click());
        expect(container.querySelector('[role="status"]').textContent).toContain('No results yet');
        expect(container.querySelector('dl')).toBeNull();
    });

    it('denies student access before requesting statistics', async () => {
        await openPage('student');
        expect(container.textContent).toContain('Access Denied');
        expect(api.get).not.toHaveBeenCalled();
    });
});
