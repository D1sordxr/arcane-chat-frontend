import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from '@/pages/login'
import { MessengerPage } from '@/pages/messenger'
import { RegisterPage } from '@/pages/register'
import { GuestOnlyRoute, ProtectedRoute } from './AuthGuard'

export function AppRouter() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<MessengerPage />} />
        <Route path="/chat/:chatId" element={<MessengerPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
