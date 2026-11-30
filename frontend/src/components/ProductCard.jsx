import { Link } from 'react-router-dom';

// ProductCard presenta los datos de un producto.
// Recibe el identificador, los datos visibles (categoria es el nombre, opcional)
// y la función del carrito.
function ProductCard({ id, nombre, precio, imagenUrl, categoria, onAgregar, bloqueado, favorito, onFavorito, favoritoPendiente, puedeComprar }) {
  return (
    <article className="product-card">
      <button type="button" className="favorito-boton" aria-label={`${favorito ? 'Quitar' : 'Agregar'} ${nombre} ${favorito ? 'de' : 'a'} favoritos`} aria-pressed={favorito} onClick={onFavorito} disabled={favoritoPendiente}>
        <span aria-hidden="true">{favorito ? '♥' : '♡'}</span>
      </button>
      {/* La imagen es opcional al crear un producto: sin imagen se muestra un recuadro. */}
      {imagenUrl ? (
        <img src={imagenUrl} alt={nombre} loading="lazy" />
      ) : (
        <div className="sin-imagen">Sin imagen</div>
      )}

      <div className="product-card-cuerpo">
        {categoria && <span className="etiqueta-categoria">{categoria}</span>}

        <h3>{nombre}</h3>

        <p className="precio">
          {precio !== undefined
            ? `$${precio.toLocaleString('es-AR')}`
            : 'Consultar precio'}
        </p>

        <div className="product-card-acciones">
          {/* Permite acceder al detalle del producto seleccionado. */}
          <Link className="boton boton-secundario" to={`/productos/${id}`}>
            Ver detalle
          </Link>

          {/* El botón conserva la funcionalidad del carrito. */}
          {puedeComprar && <button className="boton" onClick={onAgregar} disabled={bloqueado}>
            Agregar al carrito
          </button>}
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
