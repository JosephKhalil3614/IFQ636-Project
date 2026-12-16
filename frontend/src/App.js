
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

import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Tasks from './pages/Tasks';
import CreateQuizForm from './pages/CreateQuizForm';
import Quizzes from './pages/Quizzes';
import ViewQuiz from './pages/ViewQuiz';
import QuizStatistics from './pages/QuizStatistics';

import { useAuth } from './context/AuthContext';

function HomeRedirect() {
    const { user } = useAuth();

    if (!user?.token) {
        return <Navigate to="/login" replace />;
    }

    return (
        <Navigate
            to={user.role === 'teacher' ? '/dashboard' : '/tasks'}
            replace
        />
    );
}

function HideNavbar() {
    const location = useLocation();
    const path = location.pathname.toLowerCase();

    const teacherPage =
        path === '/dashboard' ||
        path === '/create-quiz' ||
        path === '/quizzes' ||
        path.startsWith('/quizzes/');

    return (
        <>
            {!teacherPage && <Navbar />}

            <Routes>
                <Route path="/" element={<HomeRedirect />} />

                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/tasks" element={<Tasks />} />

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
