import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  clearAuthError,
  loginUser,
  logoutUser,
  markHasStar as markHasStarAction,
  signupUser,
} from '../store/slices/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await dispatch(loginUser({ email, password }));
      if (loginUser.fulfilled.match(result)) {
        return { ok: true as const, user: result.payload };
      }
      return {
        ok: false as const,
        error: result.payload?.message ?? 'Unable to log in',
        fieldErrors: result.payload?.fieldErrors ?? {},
      };
    },
    [dispatch]
  );

  const signup = useCallback(
    async (email: string, password: string) => {
      const result = await dispatch(signupUser({ email, password }));
      if (signupUser.fulfilled.match(result)) {
        return { ok: true as const, user: result.payload };
      }
      return {
        ok: false as const,
        error: result.payload?.message ?? 'Unable to sign up',
        fieldErrors: result.payload?.fieldErrors ?? {},
      };
    },
    [dispatch]
  );

  const logout = useCallback(() => dispatch(logoutUser()), [dispatch]);
  const markHasStar = useCallback(() => dispatch(markHasStarAction()), [dispatch]);
  const clearError = useCallback(() => dispatch(clearAuthError()), [dispatch]);

  return {
    ...auth,
    login,
    signup,
    logout,
    markHasStar,
    clearError,
  };
}
