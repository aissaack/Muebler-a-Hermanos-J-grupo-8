import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import ProductCard from './ProductCard';
import { useCarrito } from '../context/CarritoContext';
import { useAuth } from '../AuthContext';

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
  const { usuario, cargando, fetchAutenticado } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const usuarioActual = useRef(usuario?._id);
  // La categoría elegida se guarda en la URL (/productos?categoria=<id>):
  // así el filtro se puede compartir, sobrevive al F5 y funciona con "atrás".
  const [searchParams, setSearchParams] = useSearchParams();
  const categoria = searchParams.get('categoria') || '';
  const verFavoritos = searchParams.get('favoritos') === '1';

  const [favoritos, setFavoritos] = useState([]);
  const [cargandoFavoritos, setCargandoFavoritos] = useState(false);
  const [errorFavoritos, setErrorFavoritos] = useState('');
  const [pendiente, setPendiente] = useState('');
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    let activo = true;
    usuarioActual.current = usuario?._id;
    setFavoritos([]);
    setErrorFavoritos('');
    setPendiente('');
    if (!usuario?._id || cargando) {
      setCargandoFavoritos(false);
      return () => { activo = false; };
    }
    setCargandoFavoritos(true);
    fetchAutenticado(`${API_URL}/api/usuarios/favoritos`)
      .then(async (res) => {
        if (!res.ok) throw new Error('No se pudieron cargar los favoritos.');
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error('No se pudieron cargar los favoritos.');
        if (activo) setFavoritos(data);
      })
      .catch(() => { if (activo) setErrorFavoritos('No se pudieron cargar los favoritos.'); })
      .finally(() => { if (activo) setCargandoFavoritos(false); });
    return () => { activo = false; };
  }, [usuario?._id, cargando, fetchAutenticado, reintento]);

  const cambiarFavorito = async (producto) => {
    if (!usuario) {
      navigate('/login', { state: { from: location } });
      return;
    }
    const cuenta = usuario._id;
    const guardado = favoritos.some((item) => item._id === producto._id);
    setPendiente(producto._id);
    setErrorFavoritos('');
    try {
      const res = await fetchAutenticado(`${API_URL}/api/usuarios/favoritos/${producto._id}`, {
        method: guardado ? 'DELETE' : 'PUT',
      });
      if (!res.ok) throw new Error('No se pudo actualizar favoritos.');
      if (usuarioActual.current === cuenta) {
        setFavoritos((actual) => guardado ? actual.filter((item) => item._id !== producto._id) : [...actual, producto]);
      }
    } catch {
      if (usuarioActual.current === cuenta) setErrorFavoritos('No se pudo actualizar favoritos. Intentá nuevamente.');
    } finally {
      if (usuarioActual.current === cuenta) setPendiente('');
    }
  };

  const [categorias, setCategorias] = useState([]);

  // Último resultado recibido y la categoría a la que corresponde.
  // Mientras no coincida con la categoría elegida, todavía se está cargando.
  const [resultado, setResultado] = useState({ categoria: null, productos: [], error: null });
  const loading = resultado.categoria !== categoria;
  const { error } = resultado;
  const productos = verFavoritos ? favoritos : resultado.productos;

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
  if (verFavoritos && !usuario && !cargando) {
    contenido = <p className="estado">Iniciá sesión para ver tus favoritos.</p>;
  } else if (verFavoritos && (cargando || cargandoFavoritos)) {
    contenido = <p className="estado">Cargando favoritos...</p>;
  } else if (verFavoritos && errorFavoritos) {
    contenido = null;
  } else if (!verFavoritos && loading) {
    contenido = <p className="estado">Cargando productos...</p>;
  } else if (!verFavoritos && error) {
    contenido = <p role="alert">Error: {error}</p>;
  } else if (productos.length === 0) {
    contenido = (
      <p className="estado">
        {verFavoritos ? 'Todavía no tenés productos favoritos.' : categoria ? 'No hay productos en esta categoría.' : 'No hay productos disponibles.'}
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
            puedeComprar={!cargando && usuario?.rol !== 'admin'}
            favorito={favoritos.some((item) => item._id === producto._id)}
            onFavorito={() => cambiarFavorito(producto)}
            favoritoPendiente={Boolean(pendiente) || (Boolean(usuario) && (cargandoFavoritos || Boolean(errorFavoritos)))}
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
            aria-pressed={categoria === '' && !verFavoritos}
            onClick={() => elegirCategoria('')}
          >
            Todos
          </button>

          {categorias.filter((cat) => {
            const nombre = cat.nombre?.trim() || '';
            return nombre.toLowerCase() !== 'guardado' && !/^prueba\s+\d+$/i.test(nombre);
          }).map((cat) => (
            <button
              key={cat._id}
              type="button"
              aria-pressed={!verFavoritos && categoria === cat._id}
              onClick={() => elegirCategoria(cat._id)}
            >
              {cat.nombre}
            </button>
          ))}
          <button type="button" aria-pressed={verFavoritos} onClick={() => setSearchParams({ favoritos: '1' })}>
            Favoritos
          </button>
        </div>
      </div>

      {!cargando && usuario?.rol !== 'admin' && intento && <p role="status">Resolvé el pedido pendiente en el carrito antes de agregar productos.</p>}
      {errorFavoritos && <p role="alert">{errorFavoritos} <button type="button" onClick={() => setReintento((n) => n + 1)}>Reintentar</button></p>}
      {contenido}
    </section>
  );
}

export default ProductList;
