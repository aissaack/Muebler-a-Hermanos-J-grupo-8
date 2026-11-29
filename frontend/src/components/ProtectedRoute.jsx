import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';

// Protege un grupo de rutas: solo deja pasar a quien tenga sesión iniciada.
// Si recibe soloAdmin, además exige que el usuario sea administrador.
export default function ProtectedRoute({ soloAdmin = false }) {
  const { usuario, cargando, sesionVencida } = useAuth();
  // Guarda la ruta que el usuario intentó abrir, para poder volver después del login.
  const location = useLocation();

  // Mientras se verifica la sesión (por ejemplo, al recargar), no se decide nada todavía.
  if (cargando) return <p>Verificando sesión...</p>;

  // Sin sesión: se manda al login, avisando a dónde quería ir y si la sesión había vencido.
  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, vencida: sesionVencida }}
      />
    );
  }

  // Con sesión pero sin ser administrador, en una ruta solo para administradores.
  if (soloAdmin && usuario.rol !== 'admin') {
    return <p role="alert">No tenés permiso para acceder a esta sección.</p>;
  }

  // Si todo está bien, muestra la página que corresponde a la ruta.
  return <Outlet />;
}