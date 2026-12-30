import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { CreateStarPage } from './pages/CreateStarPage';
import { GalaxyPage } from './pages/GalaxyPage';
import { LoginPage } from './pages/LoginPage';
import { MyStarsPage } from './pages/MyStarsPage';
import { SignupPage } from './pages/SignupPage';
import { useAppDispatch } from './store/hooks';
import { fetchMe } from './store/slices/authSlice';
import { fetchStars } from './store/slices/starsSlice';

export function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    void dispatch(fetchMe());
    void dispatch(fetchStars());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GalaxyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/create"
          element={
            <ProtectedRoute>
              <CreateStarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/stars/:id/edit"
          element={
            <ProtectedRoute>
              <CreateStarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-stars"
          element={
            <ProtectedRoute>
              <MyStarsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
