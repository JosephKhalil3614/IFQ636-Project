
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const TeacherSidebar = () => {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const links = [
        { path: '/dashboard', label: 'Dashboard' },
        { path: '/create-quiz', label: 'Create Quiz' },
        { path: '/quizzes', label: 'View Quizzes' },
        { path: '/profile', label: 'View Profile' }
    ];

    return (
        <aside className="w-56 shrink-0 bg-[#10322C] text-white p-6">
            <h1 className="text-3xl font-bold mb-10">
                Quizlett
            </h1>

            <p className="text-sm text-gray-300 mb-4">
                TEACHER PORTAL
            </p>

            <nav className="space-y-2">
                {links.map(link => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        className={({ isActive }) =>
                            `block p-3 rounded-lg ${
                                isActive
                                    ? 'bg-[#3D6B58] font-semibold'
                                    : 'hover:bg-[#3D6B58]'
                            }`
                        }
                    >
                        {link.label}
                    </NavLink>
                ))}
            </nav>

            <button
                onClick={handleLogout}
                className="w-full text-left p-3 rounded-lg mt-8 hover:bg-red-700"
            >
                Logout
            </button>
        </aside>
    );
};

export default TeacherSidebar;
