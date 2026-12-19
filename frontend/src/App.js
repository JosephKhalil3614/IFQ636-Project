import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate,
    useLocation
} from 'react-router-dom';

import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import TeacherRoute from './components/TeacherRoute';
import StudentRoute from './components/StudentRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Tasks from './pages/Tasks';

import CreateQuizForm from './pages/CreateQuizForm';
import Quizzes from './pages/Quizzes';
import ViewQuiz from './pages/ViewQuiz';
import QuizStatistics from './pages/QuizStatistics';


import StudentDashboard from './pages/StudentDashboard';
import AttemptQuiz from './pages/AttemptQuiz';
import QuizResults from './pages/QuizResults';
import { useAuth } from './context/AuthContext';

function HomeRedirect() {
    const { user } = useAuth();
    if (!user?.token) {
        return <Navigate to="/login" replace />;
    }
    if (user.role === 'teacher') {
        return <Navigate to="/dashboard" replace />;
    }
    if (user.role === 'student') {
        return <Navigate to="/student" replace />;
    }
    return <Navigate to="/login" replace />;
}

function HideNavbar() {
    const location = useLocation();
    const path = location.pathname.toLowerCase();
    const teacherPage =
        path === '/dashboard' ||
        path === '/create-quiz' ||
        path === '/quizzes' ||
        path.startsWith('/quizzes/');
    const studentPage =
        path === '/student' ||
        path.startsWith('/student/');
    return (
        <>
            {!teacherPage && !studentPage && <Navbar />}
            <Routes>
                {}
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/tasks" element={<Tasks />} />
                {}
                <Route
                    path="/dashboard"
                    element={
                        <TeacherRoute>
                        <Dashboard />
                        </TeacherRoute>
                    }
                />
                <Route
                    path="/create-quiz"
                    element={
                        <TeacherRoute>
                        <CreateQuizForm key="create" />
                        </TeacherRoute>
                    }
                />
                <Route
                    path="/quizzes"
                    element={
                        <TeacherRoute>
                        <Quizzes />
                        </TeacherRoute>
                    }
                />
                <Route
                    path="/quizzes/:id"
                    element={
                        <TeacherRoute>
                        <ViewQuiz />
                        </TeacherRoute>
                    }
                />
                <Route
                    path="/quizzes/:id/statistics"
                    element={
                        <TeacherRoute>
                        <QuizStatistics />
                        </TeacherRoute>
                    }
                />
                <Route
                    path="/quizzes/:id/edit"
                    element={
                        <TeacherRoute>
                        <CreateQuizForm key="edit" />
                        </TeacherRoute>
                    }
                />
                {}
                <Route element={<StudentRoute />}>
                    <Route
                        path="/student"
                        element={<StudentDashboard />}
                    />
                    <Route
                        path="/student/attempts/:attemptId"
                        element={<AttemptQuiz />}
                    />
                    <Route
                        path="/student/results"
                        element={<QuizResults />}
                    />
                </Route>
                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>
        </>
    );
}
function App() {
    return (
        <Router>
            <HideNavbar />
        </Router>
    );
}
export default App;