
import React, {
    createContext,
    useState,
    useContext
} from 'react';

const AuthContext = createContext();
const storageKey = 'quizlett.session';

function restoreSession() {
    try {
        const session = JSON.parse(sessionStorage.getItem(storageKey));
        return session?.token ? session : null;
    } catch {
        return null;
    } 
}

const SESSION_KEY = 'quizlett_user';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const storedUser = sessionStorage.getItem(SESSION_KEY);

            return storedUser
                ? JSON.parse(storedUser)
                : null;
        } catch {
            return null;
        }
    });

    const login = (userData) => {
        setUser(userData);

        sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify(userData)
        );
    };

    const logout = () => {
        setUser(null);
        sessionStorage.removeItem(SESSION_KEY);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
