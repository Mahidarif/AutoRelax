import { createContext, useContext, useReducer, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext();

const readStoredUser = () => {
  try {
    const raw = sessionStorage.getItem('userInfo');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    sessionStorage.removeItem('userInfo');
    return null;
  }
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN':
      sessionStorage.setItem('userInfo', JSON.stringify(action.payload));
      return { ...state, user: action.payload, loading: false };
    case 'LOGOUT':
      sessionStorage.removeItem('userInfo');
      return { ...state, user: null, loading: false };
    case 'FINISH_LOADING':
      return { ...state, loading: false };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, {
    user: readStoredUser(),
    loading: false,
  });

  useEffect(() => {
    const handleExpired = () => dispatch({ type: 'LOGOUT' });
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/users/login', { email, password });
    dispatch({ type: 'LOGIN', payload: data });
    return data;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/users/register', { name, email, password });
    dispatch({ type: 'LOGIN', payload: data });
    return data;
  };

  const logout = () => dispatch({ type: 'LOGOUT' });

  const updateProfile = async (userData) => {
    const { data } = await api.put('/users/profile', userData);
    dispatch({ type: 'LOGIN', payload: data });
    return data;
  };

  const changeAdminPassword = async ({ currentPassword, newPassword, confirmPassword }) => {
    const { data } = await api.put('/admin/change-password', {
      currentPassword,
      newPassword,
      confirmPassword,
    });
    const { message, ...sessionUser } = data;
    if (sessionUser?.token) {
      dispatch({ type: 'LOGIN', payload: sessionUser });
    }
    return data;
  };

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, updateProfile, changeAdminPassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
