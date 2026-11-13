import { NavLink, Outlet } from 'react-router'

function MainLayout() {
  return (
    <>
      <header>
        <nav>
          <NavLink to="/">After Class</NavLink>
          <NavLink to="/events/new">Create Event</NavLink>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>
    </>
  )
}

export default MainLayout