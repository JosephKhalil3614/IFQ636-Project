
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const TeacherRoute = ({ children }) => {
    const { user } = useAuth();

    if (!user?.token) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== 'teacher') {
        return (
            <div className="max-w-lg mx-auto mt-20 p-6 bg-white rounded-xl shadow-sm">
                <h1 className="text-2xl font-bold text-red-700">
                    Access Denied
                </h1>

                <p className="mt-4">
                    Only teachers can access quiz management.
                </p>
            </div>
        );
    }

    return children;
};

export default TeacherRoute;
