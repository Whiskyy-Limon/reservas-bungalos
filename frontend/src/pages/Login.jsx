import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import Alert from '../components/Alert';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const user = await login(form.email, form.password);
      const fallback = user.role === 'admin' ? '/admin' : '/';
      navigate(location.state?.from?.pathname || fallback, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container section auth">
      <form className="card auth__card" onSubmit={submit}>
        <h1>Ingresar</h1>
        <label>
          Correo
          <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </label>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <button className="btn btn--primary btn--block" disabled={sending}>
          {sending ? 'Ingresando…' : 'Ingresar'}
        </button>
        <p className="small">
          ¿No tienes cuenta? <Link to="/registro">Créala aquí</Link>
        </p>
        <div className="notice small">
          <strong>Cuentas de prueba</strong> (después de <code>npm run seed</code>):
          <br />
          Cliente: cliente@demo.pe / Cliente12345
          <br />
          Admin: admin@bungalows.pe / Admin12345
        </div>
      </form>
    </div>
  );
}
