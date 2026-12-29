import { NavLink } from 'react-router-dom'

export default function NavBar() {
  return (
    <nav>
      <div className="nav-tabs">
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/about">About</NavLink>
      </div>
    </nav>
  )
}
