import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const { items, eliminarDelCarrito, vaciarCarrito } = useCarrito();
  const { usuario, cargando, fetchAutenticado } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [enviando, setEnviando] = useState(false);
  // Guarda la clave de intento junto con la huella del pedido: se reutiliza al
  // reintentar la misma solicitud y se renueva si el carrito cambia.
  const intento = useRef(null);

  if (mensaje) return <p className="mensaje-exito" role="status">{mensaje}</p>;
  if (items.length === 0) return <p>El carrito está vacío.</p>;

  const total = items.reduce((acc, item) => acc + item.precio, 0);

  const obtenerClaveIntento = (productos) => {
    const huella = JSON.stringify(productos);
    if (!intento.current || intento.current.huella !== huella) {
      intento.current = { clave: generarClaveIntento(), huella };
    }
    return intento.current.clave;
  };

  const finalizarCompra = async () => {
    if (enviando) return;

    // Exige inicio de sesión: un visitante va al login sin enviar el pedido.
    if (!usuario) {
      navigate('/login');
      return;
    }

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

    if (precioInvalido) {
      setError('El precio de uno o más productos no es válido');
      return;
    }

    setEnviando(true);

    try {
      const res = await fetchAutenticado(`${API_URL}/api/pedidos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': obtenerClaveIntento(productos),
        },
        body: JSON.stringify({ productos }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const err = new Error(data.message || data.error || 'No se pudo finalizar la compra');
        err.codigo = data.codigo;
        throw err;
      }

      // Vacía el carrito únicamente si el pedido se guardó correctamente.
      intento.current = null;
      vaciarCarrito();
      setMensaje('¡Pedido realizado con éxito!');
    } catch (err) {
      // Ante un cambio de precio se pide una nueva confirmación con otra clave.
      if (err.codigo === 'PRECIO_CAMBIADO') intento.current = null;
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
            <button className="boton" onClick={() => eliminarDelCarrito(index)}>Eliminar</button>
          </li>
        ))}
      </ul>
      <p className="carrito-total">
        <strong>Total: ${total.toLocaleString('es-AR')}</strong>
      </p>

      {error && <p role="alert">{error}</p>}

      <button className="boton" onClick={finalizarCompra} disabled={enviando || cargando}>
        {enviando ? 'Enviando...' : 'Finalizar compra'}
      </button>
    </section>
  );
}

export default Carrito;
