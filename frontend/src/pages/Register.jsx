import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import Alert from '../components/Alert';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await register({ ...form, phone: form.phone || undefined });
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container section auth">
      <form className="card auth__card" onSubmit={submit}>
        <h1>Crear cuenta</h1>
        <label>
          Nombre completo
          <input autoComplete="name" value={form.name} onChange={set('name')} required minLength="2" />
        </label>
        <label>
          Correo
          <input type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>
          Celular (opcional)
          <input type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} maxLength="20" />
        </label>
        <label>
          Contraseña
          <input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required minLength="8" />
          <small className="muted">Mínimo 8 caracteres</small>
        </label>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <button className="btn btn--primary btn--block" disabled={sending}>
          {sending ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <p className="small">
          ¿Ya tienes cuenta? <Link to="/login">Ingresa</Link>
        </p>
      </form>
    </div>
  );
}
