import { useState } from 'react';
// NUEVO: se agrega useLocation para leer de dónde viene el usuario.
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const API_URL = import.meta.env.VITE_API_URL || '';

export default function AuthForm({ registro = false }) {
  const [form, setForm] = useState({ nombre: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  // NUEVO: ProtectedRoute manda acá la ruta que el usuario quería abrir ("from")
  // y si la sesión había vencido ("vencida").
  const location = useLocation();
  const { from, vencida } = location.state || {};

  const enviar = async (event) => {
    event.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${registro ? 'registro' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registro ? form : { email: form.email, password: form.password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || 'No se pudo completar la solicitud');
      if (registro) navigate('/login', { state: { mensaje: 'Cuenta creada. Iniciá sesión.' } });
      else {
        iniciarSesion(data.token, data.usuario);
        // NUEVO: si venía de una ruta protegida, vuelve a ella; si no, va a /productos.
        navigate(from ? from.pathname + from.search : '/productos', { replace: true });
      }
    } catch (err) { setError(err.message || 'No se pudo conectar con el servidor'); }
    finally { setEnviando(false); }
  };
  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  return <section className="contacto-form">
    <h2>{registro ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
    {/* NUEVO: aviso que aparece solo cuando la sesión venció. */}
    {!registro && vencida && <p role="alert">Tu sesión venció. Iniciá sesión de nuevo.</p>}
    <form onSubmit={enviar}>
      {registro && <><label htmlFor="nombre">Nombre</label><input id="nombre" name="nombre" value={form.nombre} onChange={cambiar} required /></>}
      <label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={cambiar} required />
      <label htmlFor="password">Contraseña</label><input id="password" name="password" type="password" autoComplete={registro ? 'new-password' : 'current-password'} value={form.password} onChange={cambiar} required />
      {error && <p role="alert">{error}</p>}
      <button className="boton" disabled={enviando}>{enviando ? 'Enviando...' : registro ? 'Registrarme' : 'Ingresar'}</button>
    </form>
    <Link to={registro ? '/login' : '/registro'}>{registro ? 'Ya tengo cuenta' : 'Crear cuenta'}</Link>
  </section>;
}