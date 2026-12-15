import { RouterProvider } from 'react-router';
import { router } from './router.js';
import AuthProvider from '@/features/auth/AuthProvider.jsx';

export default function App() {
  return <AuthProvider><RouterProvider router={router} /></AuthProvider>;
}
