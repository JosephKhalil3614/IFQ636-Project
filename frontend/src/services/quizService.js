
import axiosInstance from '../axiosConfig';

// Attach the authenticated user's JWT to API requests.
const authConfig = (token) => ({
    headers: {
        Authorization: `Bearer ${token}`
    }
});

// Retrieve all quizzes belonging to the teacher.
export const getQuizzes = async (token) => {
    const response = await axiosInstance.get(
        '/api/quizzes',
        authConfig(token)
    );

    return response.data.quizzes;
};

// Retrieve an individual quiz.
export const getQuiz = async (id, token) => {
    const response = await axiosInstance.get(
        `/api/quizzes/${id}`,
        authConfig(token)
    );

    return response.data.quiz;
};

export const getQuizStatistics = async (id, token, signal) => {
    const response = await axiosInstance.get(
        `/api/quizzes/${id}/statistics`,
        { ...authConfig(token), signal }
    );
    return response.data;
};

// Create a new quiz.
export const createQuiz = async (quizData, token) => {
    const response = await axiosInstance.post(
        '/api/quizzes',
        quizData,
        authConfig(token)
    );

    return response.data;
};

// Update an existing quiz.
export const updateQuiz = async (id, quizData, token) => {
    const response = await axiosInstance.put(
        `/api/quizzes/${id}`,
        quizData,
        authConfig(token)
    );

    return response.data;
};

// Delete an existing quiz.
export const deleteQuiz = async (id, token) => {
    const response = await axiosInstance.delete(
        `/api/quizzes/${id}`,
        authConfig(token)
    );

    return response.data;
};
