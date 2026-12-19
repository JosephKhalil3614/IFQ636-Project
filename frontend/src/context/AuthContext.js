import React, { createContext, useState, useContext } from 'react';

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

export const AuthProvider = ({ children }) => {
const [user, setUser] = useState(restoreSession);
  const login = (userData) => {
    const session = {
      id: userData.id,
      name: userData.name,
      email: userData.email,
      role: userData.role,
      token: userData.token,
    };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(session));
    } catch {
      console.error('Failed to save session');
    }
    setUser(session);
  };

  const logout = () => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      console.error('Failed to remove session');
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
