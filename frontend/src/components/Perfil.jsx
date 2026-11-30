import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Página con los datos de la cuenta del usuario que inició sesión.
// Solo se llega acá a través de ProtectedRoute, así que "usuario" siempre existe.
export default function Perfil() {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();

  // Cierra la sesión y lleva al inicio.
  const salir = () => {
    cerrarSesion();
    navigate('/');
  };

  return (
    <section className="cuenta perfil">
      <h2>Mi perfil</h2>

      {/* Datos de la cuenta que devuelve el servidor. */}
      <dl className="perfil-datos">
        <div><dt>Nombre</dt><dd>{usuario.nombre}</dd></div>
        <div><dt>Email</dt><dd>{usuario.email}</dd></div>
        <div><dt>Tipo de cuenta</dt><dd>{usuario.rol === 'admin' ? 'Administrador' : 'Cliente'}</dd></div>
      </dl>

      <div className="perfil-acciones">
        {usuario.rol !== 'admin' && <Link className="boton boton-secundario" to="/mis-pedidos">Ver mis pedidos</Link>}
        <button className="boton" onClick={salir}>Cerrar sesión</button>
      </div>
    </section>
  );
}
