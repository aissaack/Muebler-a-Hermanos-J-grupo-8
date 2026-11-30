// frontend/src/components/Navbar.jsx

import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useCarrito } from '../context/CarritoContext';

// Barra de navegación: permite acceder a las páginas y consultar el carrito.
function Navbar() {
  const { usuario, cerrarSesion, cargando } = useAuth();
  const { items } = useCarrito();
  // Suma los precios de todos los productos del carrito.
  const total = items.reduce((acc, item) => acc + item.precio, 0);

  return (
    <header>
      <nav>
        {/* La marca también lleva al inicio. */}
        <h1>
          <Link to="/">Mueblería Hermanos Jota</Link>
        </h1>

        {/* NavLink funciona como Link (cambia de ruta sin recargar)
            y además agrega la clase "active" al enlace de la página actual. */}
        <ul>
          <li>
            {/* end: "Inicio" solo queda activo en "/", no en todas las rutas. */}
            <NavLink className="link-nav" to="/" end>Inicio</NavLink>
          </li>
          <li>
            <NavLink className="link-nav" to="/productos">Productos</NavLink>
          </li>
          <li>
            <NavLink className="link-nav" to="/contacto">Contacto</NavLink>
          </li>
          {/* NUEVO: estos dos links aparecen solo si hay sesión iniciada. */}
          {usuario && <li>
            <Link className="link-nav" to="/perfil">Mi perfil</Link>
          </li>}
          {usuario && usuario.rol !== 'admin' && <li>
            <Link className="link-nav" to="/mis-pedidos">Mis pedidos</Link>
          </li>}
          {/* Acceso al formulario de alta de productos (ruta /admin/crear-producto). */}
          {usuario?.rol === 'admin' && (
            <li>
              <NavLink className="link-nav" to="/admin/crear-producto">Crear producto</NavLink>
            </li>
          )}
          {usuario ? (
            <li>
              <button type="button" className="link-nav" onClick={cerrarSesion}>
                Cerrar sesión ({usuario.nombre})
              </button>
            </li>
          ) : (
            <>
              <li>
                <NavLink className="link-nav" to="/login">Ingresar</NavLink>
              </li>
              <li>
                <NavLink className="link-nav" to="/registro">Crear cuenta</NavLink>
              </li>
            </>
          )}
        </ul>

        {/* Muestra la cantidad de productos y el importe total del carrito. */}
        {!cargando && usuario?.rol !== 'admin' && <Link className="boton carrito-boton" to="/carrito">
          🛒 Carrito ({items.length}) — $
          {total.toLocaleString('es-AR')}
        </Link>}
      </nav>
    </header>
  );
}

export default Navbar;
