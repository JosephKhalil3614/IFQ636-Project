import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../student.css';

export default function StudentSidebar() {
    const { logout } = useAuth();
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const resultsActive = /^\/student\/results(?:\/|$)/i.test(pathname);
    const profileActive = pathname.toLowerCase() === '/profile';
    const dashboardActive = !resultsActive && !profileActive;
    const links = [
        { to: '/student', label: 'Dashboard', active: dashboardActive },
        { to: '/student/results', label: 'My Results', active: resultsActive },
        { to: '/profile', label: 'View Profile', active: profileActive }
    ];
    function handleLogout() {
        logout();
        navigate('/login', { replace: true });
    }
    return (
        <aside className="student-sidebar">
            <Link to="/student" className="student-brand">Quizlett</Link>
            <p className="student-portal-label">STUDENT PORTAL</p>
            <nav aria-label="Student navigation" className="student-nav">
                {links.map(link => (
                    <Link
                        key={link.to}
                        to={link.to}
                        className={`student-nav-link${link.active ? ' active' : ''}`}
                        aria-current={link.active ? 'page' : undefined}
                    >
                        {link.label}
                    </Link>
                ))}
                <button type="button" className="student-nav-link student-logout" onClick={handleLogout}>
                    Logout
                </button>
            </nav>
        </aside>
    );
}
