import { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';

const API_URL = import.meta.env.VITE_API_URL || '';

// MisPedidos: muestra los pedidos del usuario autenticado.
function MisPedidos() {
  const { fetchAutenticado } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;

    fetchAutenticado(`${API_URL}/api/pedidos`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || data.error || 'No se pudieron cargar tus pedidos');
        if (activo) setPedidos(Array.isArray(data) ? data : data?.pedidos || []);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [fetchAutenticado]);

  return (
    <section>
      <h2>Mis pedidos</h2>

      {cargando && <p>Cargando pedidos...</p>}
      {error && <p role="alert">{error}</p>}

      {!cargando && !error && pedidos.length === 0 && (
        <p>Todavía no tenés pedidos realizados.</p>
      )}

      {!cargando && !error && pedidos.length > 0 && (
        <ul>
          {pedidos.map((pedido) => (
            <li key={pedido._id}>
              <p>
                <strong>Pedido #{pedido._id}</strong>
                {pedido.estado && ` — ${pedido.estado}`}
                {pedido.createdAt && ` (${new Date(pedido.createdAt).toLocaleDateString('es-AR')})`}
              </p>
              <ul>
                {pedido.productos?.map((item, i) => (
                  <li key={`${item.producto?._id || item.producto || i}-${i}`}>
                    {item.nombre || item.producto?.nombre || 'Producto'} × {item.cantidad}
                  </li>
                ))}
              </ul>
              <p>
                <strong>
                  Total: $
                  {(pedido.totalCentavos !== undefined
                    ? pedido.totalCentavos / 100
                    : pedido.total ?? 0
                  ).toLocaleString('es-AR')}
                </strong>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default MisPedidos;
