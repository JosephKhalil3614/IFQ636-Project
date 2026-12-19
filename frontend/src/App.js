import {
    BrowserRouter as Router,
    Routes,
    Route,
    useLocation
} from 'react-router-dom';

import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Tasks from './pages/Tasks';
import CreateQuizForm from './pages/CreateQuizForm';
import StudentDashboard from './pages/StudentDashboard';
import AttemptQuiz from './pages/AttemptQuiz';
import QuizResults from './pages/QuizResults';
import StudentRoute from './components/StudentRoute';

function HideNavbar() {
    const location = useLocation();
    return (
        <>
            {location.pathname.toLowerCase() !== '/create-quiz' &&
            !location.pathname.toLowerCase().startsWith('/student') &&
            <Navbar/>}
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/create-quiz" element={<CreateQuizForm />} />
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student/quizzes/:quizId" element={<AttemptQuiz />} />
                <Route path="/student/results/:resultId" element={<QuizResults />} />
            </Routes>
        </>
    );
}
function App() {
    return (
        <Router>
        <HideNavbar/>
        </Router>
    );
}

export default App;
