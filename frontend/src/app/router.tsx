import { BrowserRouter, Link, Route, Routes } from 'react-router'
import MainLayout from '../shared/layouts/MainLayout'
import ExplorePage from '../features/events/pages/ExplorePage'
import CreateEventPage from '../features/events/pages/CreateEventPage'
import LandingPage from '../features/landing/pages/LandingPage'
import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'
import ProfilePage from '../features/profiles/pages/ProfilePage'
import ProtectedRoute from '../features/auth/components/ProtectedRoute'
import TwoFactorPage from '../features/auth/pages/TwoFactorPage'
import GuestOnlyRoute from '../features/auth/components/GuestOnlyRoute'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          {/* Public pages */}

          {/* Public pages */}
          <Route path="/" element={<LandingPage />} />

          {/* Guest-only pages */}
          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* 2FA verification */}
          <Route path="/2fa" element={<TwoFactorPage />} />

          {/* Application pages */}
          <Route path="/explore" element={<ExplorePage />} />
          {/* Protcted apps */}
          <Route element={<ProtectedRoute />}>
            <Route path="/events/new" element={<CreateEventPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Not found */}
          <Route
            path="*"
            element={
              <section className="p-10">
                <h1>Page not found</h1>
                <Link to="/">Back to home</Link>
              </section>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
