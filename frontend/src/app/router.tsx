import { BrowserRouter, Link, Route, Routes } from 'react-router'
import MainLayout from '../shared/layouts/MainLayout'
import ExplorePage from '../features/events/pages/ExplorePage'
import CreateEventPage from '../features/events/pages/CreateEventPage'
import MyEventsPage from '../features/events/pages/MyEventsPage'

import LandingPage from '../features/landing/pages/LandingPage'
import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'
import ProtectedRoute from '../features/auth/components/ProtectedRoute'
import TwoFactorPage from '../features/auth/pages/TwoFactorPage'
import GuestOnlyRoute from '../features/auth/components/GuestOnlyRoute'
import EventDetailsPage from '../features/events/pages/EventDetailsPage'
import FriendsPage from '../features/friends/page/FriendsPage'
import GroupChatPage from '../features/chat/pages/GroupChatPage'
import PrivacyPolicyPage from '../features/legal/pages/PrivacyPolicyPage'
import TermsOfServicePage from '../features/legal/pages/TermsOfServicePage'
import AdminRoute from '../features/auth/components/AdminRoute'
import AdminPage from '../features/admin/pages/AdminPage'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          {/* Public pages */}

          {/* Public pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          {/* Guest-only pages */}
          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* 2FA verification */}
          <Route path="/2fa" element={<TwoFactorPage />} />

          {/* Application pages */}
          {/* Protcted apps */}
          <Route element={<ProtectedRoute />}>
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/my-events" element={<MyEventsPage />} />
            <Route path="/events/new" element={<CreateEventPage />} />
            <Route path="/events/:eventId" element={<EventDetailsPage />} />
            <Route path="/events/:eventId/chat" element={<GroupChatPage />} />
            <Route path="/profile" element={<ExplorePage />} />
            <Route path="/friends" element={<FriendsPage />} />
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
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
