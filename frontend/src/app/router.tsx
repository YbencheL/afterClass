import { BrowserRouter, Link, Route, Routes } from 'react-router'
import MainLayout from '../shared/layouts/MainLayout'
import ExplorePage from '../features/events/pages/ExplorePage'
import CreateEventPage from '../features/events/pages/CreateEventPage'
import LandingPage from '../features/landing/pages/LandingPage'
import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Application pages */}
        <Route element={<MainLayout />}>
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/events/new" element={<CreateEventPage />} />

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
