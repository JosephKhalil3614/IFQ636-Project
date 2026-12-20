import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StudentSidebar from './StudentSidebar';
export default function StudentRoute() {
    const { user } = useAuth();
    if (!user?.token) return <Navigate to="/login" replace />;
    if (user.role !== 'student') return <Navigate to="/tasks" replace />;

    return (
        <div className="student-portal">
            <StudentSidebar />

            <div className="student-content">
                <Outlet />
            </div>
        </div>
    );
}