import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Contexto que comparte los datos de la sesión con toda la aplicación.
const AuthContext = createContext(null);
const API_URL = import.meta.env.VITE_API_URL || '';
// Nombre con el que se guarda el token en sessionStorage.
const CLAVE = 'muebleria_token';

// Lee la fecha de vencimiento (exp) que trae el token y la devuelve en milisegundos.
// Si el token no se puede leer, devuelve 0 (se trata como vencido).
function vencimiento(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(parte)).exp * 1000 || 0;
  } catch {
    return 0;
  }
}

export function AuthProvider({ children }) {
  // Token guardado: se recupera de sessionStorage para que la sesión sobreviva a la recarga.
  const [token, setToken] = useState(() => sessionStorage.getItem(CLAVE));
  // Datos del usuario (nombre, email, rol). Null mientras no hay sesión.
  const [usuario, setUsuario] = useState(null);
  // True mientras se verifica el token con el servidor.
  const [cargando, setCargando] = useState(Boolean(token));
  // NUEVO: indica si la sesión se cerró porque el token venció (y no por cerrar sesión a mano).
  const [sesionVencida, setSesionVencida] = useState(false);

  // NUEVO: ahora recibe "vencida". Si es true, queda registrado que fue por vencimiento.
  const cerrarSesion = useCallback((vencida = false) => {
    sessionStorage.removeItem(CLAVE);
    setToken(null);
    setUsuario(null);
    setCargando(false);
    // Se compara con "=== true" para que el evento de un click no cuente como "vencida".
    setSesionVencida(vencida === true);
  }, []);

  const iniciarSesion = (nuevoToken, nuevoUsuario) => {
    sessionStorage.setItem(CLAVE, nuevoToken);
    // NUEVO: al iniciar sesión de nuevo, se borra el aviso de sesión vencida.
    setSesionVencida(false);
    setCargando(true);
    setUsuario(nuevoUsuario);
    setToken(nuevoToken);
  };

  // Cada vez que cambia el token, se revisa si sigue vigente y se piden los datos del usuario.
  useEffect(() => {
    if (!token) return;
    const demora = vencimiento(token) - Date.now();
    if (demora <= 0) {
      // NUEVO: el token ya estaba vencido al cargar la página.
      cerrarSesion(true);
      return;
    }
    const controlador = new AbortController();
    // NUEVO: cierra la sesión justo cuando el token venza, aunque la página siga abierta.
    const temporizador = setTimeout(() => cerrarSesion(true), demora);
    fetch(`${API_URL}/api/usuarios/perfil`, {
      headers: { Authorization: `Bearer ${token}` }, signal: controlador.signal,
    }).then(async (res) => {
      // NUEVO: el servidor respondió 401, o sea que no reconoce el token.
      if (res.status === 401) return cerrarSesion(true);
      if (!res.ok) throw new Error('No se pudo verificar la sesión');
      setUsuario(await res.json());
      setCargando(false);
    }).catch((error) => {
      // Si falló por otro motivo (por ejemplo, sin conexión), se cierra sin marcar "vencida".
      if (error.name !== 'AbortError') cerrarSesion();
    });
    // Limpieza: cancela la petición y el temporizador si el token cambia o el componente se desmonta.
    return () => { controlador.abort(); clearTimeout(temporizador); };
  }, [token, cerrarSesion]);

  // Hace una petición agregando el token. Se usa para las rutas que piden sesión.
  const fetchAutenticado = useCallback(async (url, opciones = {}) => {
    const headers = new Headers(opciones.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const respuesta = await fetch(url, { ...opciones, headers });
    // NUEVO: si una petición con sesión recibe 401, el token ya no sirve.
    // El "&& token" evita marcar "vencida" cuando un visitante sin sesión recibe un 401.
    if (respuesta.status === 401 && token) cerrarSesion(true);
    return respuesta;
  }, [token, cerrarSesion]);

  // NUEVO: "sesionVencida" se agrega a los valores que comparte el contexto.
  return <AuthContext.Provider value={{ usuario, cargando, sesionVencida, iniciarSesion, cerrarSesion, fetchAutenticado }}>{children}</AuthContext.Provider>;
}

// Hook para usar el contexto desde cualquier componente.
export const useAuth = () => useContext(AuthContext);
