import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from './ProductCard';
import { useCarrito } from '../context/CarritoContext';

const API_URL = import.meta.env.VITE_API_URL || '';

// Pide una lista a la API y verifica que la respuesta sea un array.
// Si el backend responde con error, usa su mensaje ({ message }).
const pedirLista = (url, mensajeError) =>
  fetch(url).then(async (res) => {
    const data = await res.json().catch(() => null);

    if (!res.ok) throw new Error(data?.message || mensajeError);
    if (!Array.isArray(data)) throw new Error('La respuesta de la API no es válida');

    return data;
  });

// ProductList consulta la API y muestra una tarjeta por producto.
// Tiene un filtro por categoría y administra los estados de carga, error y lista vacía.
function ProductList() {
  const { agregarAlCarrito, intento } = useCarrito();
  // La categoría elegida se guarda en la URL (/productos?categoria=<id>):
  // así el filtro se puede compartir, sobrevive al F5 y funciona con "atrás".
  const [searchParams, setSearchParams] = useSearchParams();
  const categoria = searchParams.get('categoria') || '';

  const [categorias, setCategorias] = useState([]);

  // Último resultado recibido y la categoría a la que corresponde.
  // Mientras no coincida con la categoría elegida, todavía se está cargando.
  const [resultado, setResultado] = useState({ categoria: null, productos: [], error: null });
  const loading = resultado.categoria !== categoria;
  const { productos, error } = resultado;

  // Las categorías se piden una sola vez, cuando se monta el catálogo.
  // Si fallan, el catálogo igual funciona: solo queda el botón "Todos".
  useEffect(() => {
    pedirLista(`${API_URL}/api/categorias`, 'No se pudieron cargar las categorías')
      .then(setCategorias)
      .catch(() => setCategorias([]));
  }, []);

  // Los productos se vuelven a pedir cada vez que cambia la categoría.
  // GET /api/productos devuelve todos; GET /api/productos?categoria=<id>, solo los de esa categoría.
  useEffect(() => {
    // Si se cambia de filtro antes de que llegue la respuesta anterior,
    // "vigente" pasa a false y esa respuesta vieja se descarta.
    let vigente = true;
    const query = categoria ? `?categoria=${encodeURIComponent(categoria)}` : '';

    pedirLista(`${API_URL}/api/productos${query}`, 'No se pudieron cargar los productos')
      .then((data) => vigente && setResultado({ categoria, productos: data, error: null }))
      .catch((err) => vigente && setResultado({ categoria, productos: [], error: err.message }));

    return () => {
      vigente = false;
    };
  }, [categoria]);

  // Sin id vuelve a /productos (todos); con id agrega ?categoria=<id>.
  const elegirCategoria = (id) => setSearchParams(id ? { categoria: id } : {});

  // Contenido según el estado de la consulta.
  let contenido;
  if (loading) {
    contenido = <p className="estado">Cargando productos...</p>;
  } else if (error) {
    contenido = <p role="alert">Error: {error}</p>;
  } else if (productos.length === 0) {
    contenido = (
      <p className="estado">
        {categoria ? 'No hay productos en esta categoría.' : 'No hay productos disponibles.'}
      </p>
    );
  } else {
    contenido = (
      <div className="galeria-productos">
        {productos.map((producto) => (
          <ProductCard
            key={producto._id}
            id={producto._id}
            nombre={producto.nombre}
            precio={producto.precio}
            imagenUrl={producto.imagenUrl}
            categoria={producto.categoria?.nombre}
            onAgregar={() => agregarAlCarrito(producto)}
            bloqueado={Boolean(intento)}
          />
        ))}
      </div>
    );
  }

  return (
    <section className="catalogo">
      <div className="catalogo-encabezado">
        <h2>Catálogo</h2>

        {/* aria-pressed indica cuál es el filtro activo (también lo usa el CSS). */}
        <div className="filtro-categorias" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            aria-pressed={categoria === ''}
            onClick={() => elegirCategoria('')}
          >
            Todos
          </button>

          {categorias.map((cat) => (
            <button
              key={cat._id}
              type="button"
              aria-pressed={categoria === cat._id}
              onClick={() => elegirCategoria(cat._id)}
            >
              {cat.nombre}
            </button>
          ))}
        </div>
      </div>

      {intento && <p role="status">Resolvé el pedido pendiente en el carrito antes de agregar productos.</p>}
      {contenido}
    </section>
  );
}

export default ProductList;
