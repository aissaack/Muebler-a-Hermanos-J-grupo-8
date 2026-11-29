import { createContext, useState, useContext } from 'react';

const CarritoContext = createContext();

export function CarritoProvider({ children }) {
    const [items, setItems] = useState([]);

    const agregarAlCarrito = (producto) => {
        setItems((actual) => [...actual, producto]);
    };

    const eliminarDelCarrito = (indice) => {
        setItems((actual) => actual.filter((_, i) => i !== indice));
    };

    const vaciarCarrito = () => {
        setItems([]);
    };

    return (
        <CarritoContext.Provider value={{ items, agregarAlCarrito, eliminarDelCarrito, vaciarCarrito }}>
        {children}
        </CarritoContext.Provider>
    );
}

export function useCarrito() {
    const context = useContext(CarritoContext);
    if (!context) {
        throw new Error('useCarrito debe usarse dentro de un CarritoProvider');
    }
    return context;
}

export default CarritoContext;