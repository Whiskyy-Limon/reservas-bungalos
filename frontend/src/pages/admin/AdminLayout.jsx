import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="container section">
      <h1>Panel de administración</h1>
      <nav className="tabs">
        <NavLink to="/admin" end>
          Resumen
        </NavLink>
        <NavLink to="/admin/reservas">Reservas</NavLink>
        <NavLink to="/admin/bungalos">Bungalós</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
