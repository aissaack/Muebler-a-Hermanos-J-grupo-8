// frontend/src/components/Navbar.jsx

import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useCarrito } from '../context/CarritoContext';

// Barra de navegación: permite acceder a las páginas y consultar el carrito.
function Navbar() {
  const { usuario, cerrarSesion } = useAuth();
  const { items } = useCarrito();
  // Suma los precios de todos los productos del carrito.
  const total = items.reduce((acc, item) => acc + item.precio, 0);

  return (
    <header>
      <nav>
        <h1>Mueblería Hermanos Jota</h1>

        {/* Link cambia de ruta sin recargar toda la página. */}
        <ul>
          <li>
            <Link className="link-nav" to="/">Inicio</Link>
          </li>
          <li>
            <Link className="link-nav" to="/productos">Productos</Link>
          </li>
          <li>
            <Link className="link-nav" to="/contacto">Contacto</Link>
          </li>
          {/* NUEVO: estos dos links aparecen solo si hay sesión iniciada. */}
          {usuario && <li>
            <Link className="link-nav" to="/perfil">Mi perfil</Link>
          </li>}
          {usuario && <li>
            <Link className="link-nav" to="/mis-pedidos">Mis pedidos</Link>
          </li>}
          {/* Acceso al formulario de alta de productos (ruta /admin/crear-producto). */}
          {usuario?.rol === 'admin' && <li>
            <Link className="link-nav" to="/admin/crear-producto">Crear producto</Link>
          </li>}
          {usuario ? <li><button type="button" onClick={cerrarSesion}>Cerrar sesión ({usuario.nombre})</button></li> : <><li><Link className="link-nav" to="/login">Ingresar</Link></li><li><Link className="link-nav" to="/registro">Crear cuenta</Link></li></>}
        </ul>

        {/* Muestra la cantidad de productos y el importe total del carrito. */}
        <Link className="boton carrito-boton" to="/carrito">
          🛒 Carrito ({items.length}) — $
          {total.toLocaleString('es-AR')}
        </Link>
      </nav>
    </header>
  );
}

export default Navbar;