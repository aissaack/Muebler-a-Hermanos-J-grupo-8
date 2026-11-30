import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useCarrito } from '../context/CarritoContext';

const API_URL = import.meta.env.VITE_API_URL || '';

// ProductDetail obtiene el ID de la URL y consulta el producto correspondiente.
function ProductDetail() {
  const { usuario, cargando, fetchAutenticado } = useAuth();
  const { agregarAlCarrito, intento } = useCarrito();
  // Extrae el parámetro definido en la ruta /productos/:id (es el _id del producto).
  const { id } = useParams();

  const [producto, setProducto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorEliminar, setErrorEliminar] = useState(null);
  const navigate = useNavigate();

  // Pide confirmación, elimina el producto (DELETE) y vuelve al catálogo.
  const eliminarProducto = async () => {
    if (!window.confirm(`¿Seguro que querés eliminar "${producto.nombre}"?`)) {
      return;
    }

    try {
      const res = await fetchAutenticado(`${API_URL}/api/productos/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 401) throw new Error('Tu sesión venció. Iniciá sesión nuevamente.');
        if (res.status === 403) throw new Error('No tenés permiso para administrar productos.');
        throw new Error(data.message || 'No se pudo eliminar el producto');
      }

      navigate('/productos', {
        state: { mensaje: 'Producto eliminado correctamente' },
      });
    } catch (err) {
      setErrorEliminar(err.message);
    }
  };

  // Consulta nuevamente cuando cambia el identificador de la URL.
  useEffect(() => {
    setLoading(true);
    setError(null);
    setProducto(null);

    fetch(`${API_URL}/api/productos/${id}`)
      .then((res) => {
        // 404 o 400 (id mal formado) significan que el producto no existe.
        if (res.status === 404 || res.status === 400) {
          throw new Error('Producto no encontrado');
        }

        if (!res.ok) {
          throw new Error('No se pudo cargar el producto');
        }

        return res.json();
      })
      .then((data) => setProducto(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Estados de carga y error.
  if (loading) return <p className="estado">Cargando producto...</p>;

  if (error) {
    return (
      <section className="estado">
        <p>{error}</p>
        <Link className="volver-link" to="/productos">← Volver al catálogo</Link>
      </section>
    );
  }

  // Evita intentar mostrar datos si la respuesta está vacía.
  if (!producto) {
    return <p className="estado">Producto no encontrado.</p>;
  }

  return (
    <article className="product-detail">
      {producto.imagenUrl ? (
        <img src={producto.imagenUrl} alt={producto.nombre} />
      ) : (
        <div className="sin-imagen">Sin imagen</div>
      )}

      <div className="detalle-info">
        {/* La categoría llega poblada desde la API ({ _id, nombre }) y es opcional. */}
        {producto.categoria?.nombre && (
          <span className="etiqueta-categoria">{producto.categoria.nombre}</span>
        )}

        <h2>{producto.nombre}</h2>

        <p className="precio">
          {producto.precio !== undefined
            ? `$${producto.precio.toLocaleString('es-AR')}`
            : 'Consultar precio'}
        </p>

        {/* La descripción se muestra solo si el producto tiene una. */}
        {producto.descripcion && (
          <p className="detalle-descripcion">{producto.descripcion}</p>
        )}

        {/* El stock es opcional: se muestra solo si el producto lo tiene cargado. */}
        {producto.stock !== undefined && producto.stock !== null && (
          <p className="detalle-stock">Stock disponible: {producto.stock}</p>
        )}

        <div className="detalle-acciones">
          {!cargando && usuario?.rol !== 'admin' && <button className="boton" onClick={() => agregarAlCarrito(producto)} disabled={Boolean(intento)}>
            Agregar al carrito
          </button>}

          {/* Acciones de administración: editar (PUT) y eliminar (DELETE). */}
          {usuario?.rol === 'admin' && (
            <>
              <Link className="boton boton-secundario" to={`/admin/editar-producto/${producto._id}`}>
                Editar
              </Link>
              <button className="boton boton-peligro" onClick={eliminarProducto}>
                Eliminar
              </button>
            </>
          )}
        </div>

        {!cargando && usuario?.rol !== 'admin' && intento && <p role="status">Resolvé el pedido pendiente en el carrito antes de agregar productos.</p>}

        {errorEliminar && <p role="alert">Error: {errorEliminar}</p>}

        <Link className="volver-link" to="/productos">← Volver al catálogo</Link>
      </div>
    </article>
  );
}

export default ProductDetail;
