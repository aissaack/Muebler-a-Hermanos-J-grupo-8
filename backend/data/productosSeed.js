// backend/data/productosSeed.js
// Productos iniciales que carga el script seed.js en MongoDB.
// El "id" numérico se mantiene solo como referencia: MongoDB crea su propio _id.

const productos = [
    {
    id: 1,
    nombre: "Silla Nórdica",
    categoria: "Sillas",
    descripcion: "Silla de líneas simples en madera clara, ideal para comedor.",
    precio: 45000,
    stock: 12, // unidades disponibles (dato de ejemplo)
    imagenURL: "/images/silla-nordica.jpg"
},
{
    id: 2,
    nombre: "Mesa Ratona",
    categoria: "Mesas",
    descripcion: "Mesa baja para living con tapa de madera y patas de metal.",
    precio: 32000,
    stock: 8,
    imagenURL: "/images/Mesa-Ratona.jpg"
},
{
    id: 3,
    nombre: "Estantería Industrial",
    categoria: "Guardado",
    descripcion: "Estantería de estilo industrial con estructura de hierro y estantes de madera.",
    precio: 58000,
    stock: 5,
    imagenURL: "/images/Estantería-Industria.jpg"
},
{
    id: 4,
    nombre: "Sillon Oslo",
    categoria: "Sillones",
    descripcion: "Sillón de dos cuerpos tapizado, cómodo y de diseño escandinavo.",
    precio: 125000,
    stock: 3,
    imagenURL: "/images/Sillon-Oslo.jpg"
},
{
    id: 5,
    nombre: "Escritorio Nórdico",
    categoria: "Mesas",
    descripcion: "Escritorio amplio con cajón, pensado para home office.",
    precio: 98000,
    stock: 6,
    imagenURL: "/images/Escritorio-Nórdico.jpg"
},
{
    id: 6,
    nombre: "Biblioteca Moderna",
    categoria: "Guardado",
    descripcion: "Biblioteca de cinco estantes con diseño moderno y liviano.",
    precio: 87000,
    stock: 4,
    imagenURL: "/images/Biblioteca-Moderna.jpg"
},

// Productos 7 a 17: catálogo oficial de Hermanos Jota (nombres y descripciones del catálogo).
// Los precios y el stock son datos de ejemplo, en la misma escala que los productos anteriores.
{
    id: 7,
    nombre: "Aparador Uspallata",
    categoria: "Guardado",
    descripcion: "Aparador de seis puertas fabricado en nogal sostenible con tiradores metálicos en acabado latón. Su silueta minimalista realza el veteado natural de la madera.",
    precio: 142000,
    stock: 4,
    imagenURL: "/images/aparador-uspallata.jpg"
},
{
    id: 8,
    nombre: "Biblioteca Recoleta",
    categoria: "Guardado",
    descripcion: "Sistema modular de estantes abierto con estructura de acero verde salvia y repisas en roble claro. Ideal para colecciones y objetos de diseño.",
    precio: 98000,
    stock: 6,
    imagenURL: "/images/biblioteca-recoleta.jpg"
},
{
    id: 9,
    nombre: "Mesa de Noche Aconcagua",
    categoria: "Guardado",
    descripcion: "Mesa de noche con cajón oculto de cierre suave y repisa inferior en roble certificado FSC®. Almacenamiento discreto para el dormitorio.",
    precio: 38000,
    stock: 15,
    imagenURL: "/images/mesa-noche-aconcagua.jpg"
},
{
    id: 10,
    nombre: "Butaca Mendoza",
    categoria: "Sillones",
    descripcion: "Butaca tapizada en bouclé rosa polvoriento con base de madera de guatambú. Su respaldo curvo abraza el cuerpo y ofrece máximo confort.",
    precio: 68000,
    stock: 7,
    imagenURL: "/images/butaca-mendoza.jpg"
},
{
    id: 11,
    nombre: "Sillón Copacabana",
    categoria: "Sillones",
    descripcion: "Sillón lounge en cuero cognac con base giratoria de acero. Inspirado en la estética brasilera moderna de los años 60.",
    precio: 125000,
    stock: 3,
    imagenURL: "/images/sillon-copacabana.jpg"
},
{
    id: 12,
    nombre: "Sofá Patagonia",
    categoria: "Sillones",
    descripcion: "Sofá de tres cuerpos tapizado en lino con patas cónicas de madera. Cojines de espuma de alta resiliencia y plumón reciclado.",
    precio: 185000,
    stock: 2,
    imagenURL: "/images/sofa-patagonia.jpg"
},
{
    id: 13,
    nombre: "Mesa de Centro Araucaria",
    categoria: "Mesas",
    descripcion: "Mesa de centro con sobre circular de mármol Patagonia y base de tres patas en nogal. Combina la frialdad del mármol con la calidez de la madera.",
    precio: 62000,
    stock: 9,
    imagenURL: "/images/mesa-centro-araucaria.jpg"
},
{
    id: 14,
    nombre: "Mesa Comedor Pampa",
    categoria: "Mesas",
    descripcion: "Mesa extensible de roble macizo con tablero biselado y apertura suave. Se extiende de 6 a 10 comensales.",
    precio: 168000,
    stock: 3,
    imagenURL: "/images/mesa-comedor-pampa.jpg"
},
{
    id: 15,
    nombre: "Escritorio Costa",
    categoria: "Mesas",
    descripcion: "Escritorio compacto en bambú laminado con cajón organizador y pasacables integrado. Pensado para el trabajo remoto.",
    precio: 72000,
    stock: 10,
    imagenURL: "/images/escritorio-costa.jpg"
},
{
    id: 16,
    nombre: "Sillas Córdoba",
    categoria: "Sillas",
    descripcion: "Set de cuatro sillas apilables en contrachapado de nogal con estructura tubular verde salvia. Cómodas y resistentes para el uso diario.",
    precio: 89000,
    stock: 5,
    imagenURL: "/images/sillas-cordoba.jpg"
},
{
    id: 17,
    nombre: "Silla de Trabajo Belgrano",
    categoria: "Sillas",
    descripcion: "Silla ergonómica regulable en altura con respaldo de malla transpirable y asiento en tejido reciclado. Con apoyo lumbar para largas jornadas.",
    precio: 54000,
    stock: 8,
    imagenURL: "/images/silla-trabajo-belgrano.jpg"
}
];

// Exportamos el array para que lo use seed.js
module.exports = productos;
