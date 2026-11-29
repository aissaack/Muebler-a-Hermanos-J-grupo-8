import { createContext, useCallback, useContext, useState } from 'react';

const CarritoContext = createContext();
const CLAVE = 'muebleria_carrito';

function recuperar() {
    try {
        const guardado = JSON.parse(sessionStorage.getItem(CLAVE));
        if (guardado && Array.isArray(guardado.items)) return guardado;
    } catch { /* Un estado inválido se descarta. */ }
    return { items: [], intento: null };
}

export function CarritoProvider({ children }) {
    const [estado, setEstado] = useState(recuperar);
    const actualizar = useCallback((cambio) => {
        setEstado((actual) => {
            const siguiente = cambio(actual);
            sessionStorage.setItem(CLAVE, JSON.stringify(siguiente));
            return siguiente;
        });
    }, []);

    const agregarAlCarrito = (producto) => actualizar((actual) => actual.intento ? actual : { ...actual, items: [...actual.items, producto] });
    const eliminarDelCarrito = (indice) => actualizar((actual) => actual.intento ? actual : { ...actual, items: actual.items.filter((_, i) => i !== indice) });
    const actualizarProductos = useCallback((productos) => actualizar((actual) => actual.intento ? actual : {
        ...actual, items: actual.items.map((item) => productos[item._id] || item),
    }), [actualizar]);
    // Se guarda antes de iniciar la petición para sobrevivir a una recarga inesperada.
    const guardarIntento = (intento) => {
        const siguiente = { ...estado, intento };
        sessionStorage.setItem(CLAVE, JSON.stringify(siguiente));
        setEstado(siguiente);
    };
    const limpiarIntento = () => actualizar((actual) => ({ ...actual, intento: null }));
    const compraConfirmada = () => actualizar(() => ({ items: [], intento: null }));

    return <CarritoContext.Provider value={{ ...estado, agregarAlCarrito, eliminarDelCarrito, actualizarProductos, guardarIntento, limpiarIntento, compraConfirmada }}>{children}</CarritoContext.Provider>;
}

export function useCarrito() {
    const context = useContext(CarritoContext);
    if (!context) throw new Error('useCarrito debe usarse dentro de un CarritoProvider');
    return context;
}

export default CarritoContext;
