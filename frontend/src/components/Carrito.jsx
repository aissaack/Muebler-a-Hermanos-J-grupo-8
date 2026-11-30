import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCarrito } from '../context/CarritoContext';
import { useAuth } from '../AuthContext';

const API_URL = import.meta.env.VITE_API_URL || '';

// Convierte un precio en pesos a centavos enteros sin errores de coma flotante.
// Usa la misma regla que el backend: redondea al centavo más cercano y, en un
// empate exacto, hacia arriba.
function precioACentavos(precio) {
  if (typeof precio !== 'number' || !Number.isFinite(precio) || precio < 0) return null;

  const [mantisa, exponente = '0'] = String(precio).toLowerCase().split('e');
  const [enteros, decimales = ''] = mantisa.split('.');
  const digitos = BigInt(enteros + decimales);
  const escala = Number(exponente) - decimales.length + 2;

  let centavos;
  if (escala >= 0) {
    centavos = digitos * 10n ** BigInt(escala);
  } else {
    const divisor = 10n ** BigInt(-escala);
    centavos = digitos / divisor;
    if ((digitos % divisor) * 2n >= divisor) centavos += 1n;
  }

  if (centavos > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(centavos);
}

function generarClaveIntento() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// Carrito: muestra los productos agregados, permite eliminarlos y finalizar la compra.
function Carrito() {
  const { items, intento, eliminarDelCarrito, actualizarProductos, guardarIntento, limpiarIntento, compraConfirmada } = useCarrito();
  const { usuario, cargando, fetchAutenticado } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [actualizando, setActualizando] = useState(false);
  const [problemas, setProblemas] = useState({});
  const [consultaFallida, setConsultaFallida] = useState(false);
  const [idsVerificados, setIdsVerificados] = useState('');
  const ids = [...new Set(items.map((item) => item._id))].sort().join(',');

  const consultar = useCallback(async () => {
    if (!ids || intento) return;
    setActualizando(true);
    setConsultaFallida(false);
    try {
      const resultados = await Promise.all(ids.split(',').map(async (id) => {
        const res = await fetch(`${API_URL}/api/productos/${id}`);
        if (res.status === 404) return [id, null];
        if (!res.ok) throw new Error('No se pudo actualizar el carrito');
        return [id, await res.json()];
      }));
      const disponibles = Object.fromEntries(resultados);
      setProblemas(Object.fromEntries(resultados.filter(([, producto]) => !producto)));
      actualizarProductos(disponibles);
      setIdsVerificados(ids);
    } catch {
      setConsultaFallida(true);
    } finally {
      setActualizando(false);
    }
  }, [ids, intento, actualizarProductos]);

  useEffect(() => { consultar(); }, [consultar]);

  if (cargando) return <p>Verificando sesión...</p>;
  if (usuario?.rol === 'admin') return <p role="status">Las cuentas administradoras no pueden realizar compras.</p>;
  if (mensaje) return <p className="mensaje-exito" role="status">{mensaje}</p>;
  if (items.length === 0) return <section className="carrito-vacio"><h2>Tu carrito</h2><p>El carrito está vacío.</p><Link className="boton" to="/productos">Ver productos</Link></section>;

  const total = items.reduce((acc, item) => acc + item.precio, 0);

  const cantidades = items.reduce((mapa, item) => ({ ...mapa, [item._id]: (mapa[item._id] || 0) + 1 }), {});
  const noDisponible = items.some((item) => problemas[item._id] === null || typeof item.stock !== 'number' || !Number.isFinite(item.stock) || item.stock < cantidades[item._id]);
  const otroUsuario = intento && usuario && intento.usuarioId !== usuario._id;

  const finalizarCompra = async () => {
    if (enviando) return;

    // Exige inicio de sesión: un visitante va al login sin enviar el pedido.
    if (!usuario) {
      navigate('/login', { state: { from: { pathname: '/carrito', search: '' } } });
      return;
    }

    if (otroUsuario || (!intento && (actualizando || consultaFallida || noDisponible || idsVerificados !== ids))) return;

    setError(null);

    // Agrupa unidades repetidas del carrito para enviarlas al backend.
    const productos = [];
    const mapa = new Map();
    let precioInvalido = false;

    for (const item of items) {
      const centavos = precioACentavos(item.precio);
      if (centavos === null) {
        precioInvalido = true;
        break;
      }
      if (!mapa.has(item._id)) {
        const nuevo = { producto: item._id, cantidad: 0, precioEsperadoCentavos: centavos };
        mapa.set(item._id, nuevo);
        productos.push(nuevo);
      }
      mapa.get(item._id).cantidad += 1;
    }

    if (!intento && precioInvalido) {
      setError('El precio de uno o más productos no es válido');
      return;
    }

    setEnviando(true);

    const solicitud = intento || { usuarioId: usuario._id, clave: generarClaveIntento(), cuerpo: JSON.stringify({ productos }) };
    if (!intento) guardarIntento(solicitud);

    try {
      const res = await fetchAutenticado(`${API_URL}/api/pedidos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': solicitud.clave,
        },
        body: solicitud.cuerpo,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const err = new Error(data.message || data.error || 'No se pudo finalizar la compra');
        err.codigo = data.codigo;
        err.status = res.status;
        throw err;
      }

      if (res.status !== 201) throw new Error('No se pudo confirmar el resultado del pedido');

      // Vacía el carrito únicamente si el pedido se guardó correctamente.
      compraConfirmada();
      setMensaje('¡Pedido realizado con éxito!');
    } catch (err) {
      // Ante un cambio de precio se pide una nueva confirmación con otra clave.
      if (err.status === 400 || err.status === 409) {
        setIdsVerificados('');
        limpiarIntento();
      }
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="carrito-detalle">
      <h2>Tu carrito</h2>
      <ul>
        {items.map((item, index) => (
          <li key={`${item._id}-${index}`} className="carrito-item">
            <span>{item.nombre}</span>
            <span>${item.precio.toLocaleString('es-AR')}</span>
            {problemas[item._id] === null && <span>Producto no disponible.</span>}
            {problemas[item._id] !== null && (typeof item.stock !== 'number' || !Number.isFinite(item.stock)) && <span>Stock no informado.</span>}
            {typeof item.stock === 'number' && Number.isFinite(item.stock) && item.stock < cantidades[item._id] && <span>Stock insuficiente.</span>}
            <button className="boton boton-secundario" onClick={() => eliminarDelCarrito(index)} disabled={Boolean(intento)}>Eliminar</button>
          </li>
        ))}
      </ul>
      <p className="carrito-total">
        <strong>Total: ${total.toLocaleString('es-AR')}</strong>
      </p>

      {error && <p role="alert">{error}</p>}
      {consultaFallida && <p role="alert">No se pudo actualizar el carrito. Intentá nuevamente.</p>}
      {otroUsuario && <p role="alert">Hay un pedido pendiente de otra cuenta. Iniciá sesión con la cuenta que lo envió para resolverlo.</p>}
      {intento && !otroUsuario && <p>Hay un pedido pendiente de confirmación. Reintentá la misma solicitud para conocer su resultado.</p>}
      {!intento && <button type="button" className="boton" onClick={consultar} disabled={actualizando}>{actualizando ? 'Actualizando...' : 'Actualizar carrito'}</button>}

      <button className="boton" onClick={finalizarCompra} disabled={enviando || cargando || Boolean(otroUsuario) || (!intento && (actualizando || consultaFallida || noDisponible || idsVerificados !== ids))}>
        {enviando ? 'Enviando...' : intento ? 'Reintentar pedido' : 'Finalizar compra'}
      </button>
    </section>
  );
}

export default Carrito;
