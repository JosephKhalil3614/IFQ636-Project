import axiosInstance from '../axiosConfig';

export function studentApi(token) {
    const config = { headers: { Authorization: `Bearer ${token}` } };
    const id = encodeURIComponent;
    const get = async (path, params) =>
        (await axiosInstance.get(path, { ...config, params })).data;
    const post = async path =>
        (await axiosInstance.post(path, {}, config)).data;

    return {
        getQuizzes: () => get('/api/student/quizzes'),
        getQuiz: quizId => get(`/api/student/quizzes/${id(quizId)}`),
        startAttempt: quizId => post(`/api/student/quizzes/${id(quizId)}/start`),
        getAttempts: () => get('/api/student/attempts'),
        getAttempt: attemptId => get(`/api/student/attempts/${id(attemptId)}`),
        saveAnswer: async (attemptId, questionId, selectedOptionIndex) =>
            (await axiosInstance.patch(
                `/api/student/attempts/${id(attemptId)}/answers`,
                { questionId, selectedOptionIndex }, config
            )).data,
        submitAttempt: attemptId => post(`/api/student/attempts/${id(attemptId)}/submit`),
        getResults: (page = 1) => get('/api/results', { page, limit: 20 }),
        getResult: resultId => get(`/api/results/${id(resultId)}`)
    };
}

export function errorMessage(error) {
    if (error.response?.status === 401) return 'Your session has expired. Please sign in again.';
    if (error.response?.status === 403) return error.response.data?.message || 'Access denied.';
    return error.response?.data?.message || 'Unable to complete the request. Please try again.';
}
