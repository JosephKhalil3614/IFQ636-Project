
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="bg-[#10322C] text-white p-4 flex flex-wrap justify-between items-center gap-4">
            <Link to="/" className="text-2xl font-bold">
                Quizlett
            </Link>

            <div className="flex flex-wrap items-center gap-4">
                {user ? (
                    <>
                        {user.role === 'teacher' && (
                            <>
                                <Link to="/dashboard">
                                    Dashboard
                                </Link>

                                <Link to="/create-quiz">
                                    Create a Quiz
                                </Link>

                                <Link to="/quizzes">
                                    My Quizzes
                                </Link>
                            </>
                        )}

                        <Link to="/profile">
                            Profile
                        </Link>

                        <button
                            onClick={handleLogout}
                            className="bg-red-600 px-4 py-2 rounded hover:bg-red-700"
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login">
                            Login
                        </Link>

                        <Link
                            to="/register"
                            className="bg-[#3D6B58] px-4 py-2 rounded"
                        >
                            Register
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
