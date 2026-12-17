import { createBrowserRouter, Navigate } from 'react-router';
import { RootLayout } from '../components/layout/RootLayout';
import { AdminPage } from '../pages/AdminPage';
import { AuthPage } from '../pages/AuthPage';
import { FeedPage } from '../pages/FeedPage';
import { IdeaDetailPage } from '../pages/IdeaDetailPage';
import { IdeaFormPage } from '../pages/IdeaFormPage';
import { MyIdeasPage } from '../pages/MyIdeasPage';
import { ProfilePage } from '../pages/ProfilePage';
import { HomePage } from '@/pages/HomePage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'login', element: <AuthPage mode="login" /> },
      { path: 'signup', element: <AuthPage mode="signup" /> },
      { path: 'ideas/', element: <FeedPage /> },
      { path: 'ideas/new', element: <IdeaFormPage /> },
      { path: 'ideas/:id', element: <IdeaDetailPage /> },
      { path: 'ideas/:id/edit', element: <IdeaFormPage /> },
      { path: 'my-ideas', element: <MyIdeasPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'admin', element: <AdminPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
