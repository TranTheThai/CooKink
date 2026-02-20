import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';

import FeedPage from './pages/FeedPage';
import SearchPage from './pages/SearchPage';
import RecipeDetailPage from './pages/RecipeDetailPage';
import AssistantPage from './pages/AssistantPage';
import CreateRecipePage from './pages/CreateRecipePage';
import CreatePostPage from './pages/CreatePostPage';
import PostDetailPage from './pages/PostDetailPage';
import SavedPage from './pages/SavedPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import NotFoundPage from './pages/NotFoundPage';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AuthLayout />}>
              <Route path="/auth" element={<SignInPage />} />
              <Route path="/register" element={<SignUpPage />} />
            </Route>

            <Route element={<AppLayout />}>
              <Route path="/" element={<FeedPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route
                path="/recipe/:id"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <RecipeDetailPage />
                  // </ProtectedRoute>
                  <RecipeDetailPage />
                }
              />
              <Route
                path="/post/:id"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <PostDetailPage />
                  // </ProtectedRoute>
                  <PostDetailPage />
                }
              />
              <Route
                path="/assistant"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <AssistantPage />
                  // </ProtectedRoute>
                  <AssistantPage />
                }
              />
              <Route
                path="/create"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <CreateRecipePage />
                  // </ProtectedRoute>
                  <CreateRecipePage />
                }
              />
              <Route
                path="/create-post"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <CreatePostPage />
                  // </ProtectedRoute>
                  <CreatePostPage />
                }
              />
              <Route
                path="/saved"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <SavedPage />
                  // </ProtectedRoute>
                  <SavedPage />
                }
              />
              <Route
                path="/profile"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <ProfilePage />
                  // </ProtectedRoute>
                  <ProfilePage />
                }
              />
              <Route
                path="/settings"
                element={
                  // TODO: re-enable ProtectedRoute after UI testing.
                  // <ProtectedRoute>
                  //   <SettingsPage />
                  // </ProtectedRoute>
                  <SettingsPage />
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
