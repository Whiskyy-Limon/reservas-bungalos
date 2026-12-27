import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          Bungalós del Valle
        </Link>
        <nav className="navbar__links">
          <NavLink to="/" end>
            Bungalós
          </NavLink>
          {user && <NavLink to="/mis-reservas">Mis reservas</NavLink>}
          {isAdmin && <NavLink to="/admin">Administración</NavLink>}
          {user ? (
            <>
              <span className="navbar__user">Hola, {user.name.split(' ')[0]}</span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                Salir
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Ingresar</NavLink>
              <Link to="/registro" className="btn btn--primary btn--sm">
                Crear cuenta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
