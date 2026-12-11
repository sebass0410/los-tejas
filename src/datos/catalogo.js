/* ============================================================
   CATÁLOGO DE LA TIENDA — fuente única para el frontend
   ------------------------------------------------------------
   Este archivo es el ESPEJO del catálogo canónico del servidor
   (api/_lib/catalogo.js). La web lo usa SOLO para pintar tarjetas
   y precios; NUNCA para cobrar. El precio y la disponibilidad que
   se usan al crear una orden se recalculan en el servidor con su
   propia copia, así nadie puede manipularlos desde el navegador.

   Reglas del catálogo:
   - Todos los precios van en PESOS COLOMBIANOS (COP), entero, sin
     decimales (ej. 80000 = $80.000). El COP no usa centavos en la
     práctica para merch.
   - Cada producto tiene VARIANTES. Una camiseta con talles S..XL
     es un producto con 4 variantes, cada una con su propio stock.
     Un pin sin talles es un producto con UNA variante (talle null).
   - `preventa: true` = se puede reservar aunque el stock esté en 0
     (se produce después). `activo: false` = no se muestra.
   - `colores` = colores disponibles del producto; `coloresPorTalle`
     (opcional) = colores disponibles SOLO en algunos talles. El color se
     elige en el carrito y viaja en el mensaje de WhatsApp; NO cambia el id
     de la variante (`p1-M`), así el inventario y el backend siguen igual.

   PARA CAMBIAR PRECIOS, STOCK O PRODUCTOS: editar este array y su
   gemelo en api/_lib/catalogo.js (deben quedar idénticos).
   ============================================================ */

export const MONEDA = 'COP';

/* Tamaños permitidos por tipo de producto (evita talles inválidos). */
export const TALLES_CAMISETA = ['S', 'M', 'L', 'XL'];
export const TALLES_CROP = ['S', 'M', 'L'];

/* Fábrica de variantes: arma una variante por talle con su stock.
   Si no se pasan stocks, todos arrancan en 0 (se ajustan luego). */
export function variantes(talles, stocks = []) {
  return talles.map((talle, i) => ({
    id: `-${talle}`,          // se completa con el id del producto abajo
    talle,
    stock: Number(stocks[i] ?? 0),
  }));
}

/* Productos base (el id de cada variante se completa en el export). */
const BASE = [
  {
    id: 'p1',
    nombre: 'Camiseta "Chica Ruda"',
    precio: 80000,
    imagen: '/tienda/Camiseta-hombre-chicaruda.png',
    talles: TALLES_CAMISETA,
    stocks: [3, 4, 3, 2],
    colores: ['Negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p2',
    nombre: 'Camiseta "Los Tejas"',
    precio: 80000,
    imagen: '/tienda/Camiseta-hombre-lostejas.png',
    talles: TALLES_CAMISETA,
    stocks: [3, 3, 2, 2],
    colores: ['Negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p3',
    nombre: 'Camiseta "Vomitron"',
    precio: 80000,
    imagen: '/tienda/Camiseta-hombre-vomitron.png',
    talles: TALLES_CAMISETA,
    stocks: [2, 3, 2, 1],
    colores: ['Negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p4',
    nombre: 'Crop top "Chica Ruda"',
    precio: 65000,
    imagen: '/tienda/Croptop-chicaruda.png',
    talles: TALLES_CROP,
    stocks: [2, 2, 2],
    colores: ['Negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p5',
    nombre: 'Crop top "Los Tejas"',
    precio: 65000,
    imagen: '/tienda/Croptop-lostejas.png',
    talles: TALLES_CROP,
    stocks: [2, 2, 2],
    colores: ['Negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p6',
    nombre: 'Crop top "Vomitron"',
    precio: 65000,
    imagen: '/tienda/Croptop-vomitron.png',
    talles: TALLES_CROP,
    stocks: [2, 2, 1],
    colores: ['Negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p7',
    nombre: 'Pin "Los Tejas Punk"',
    precio: 15000,
    imagen: '/tienda/Pin-lostejaspunk1.png',
    talles: [], // sin talles: una sola variante
    stocks: [30],
    colores: ['Rojo/negro'],
    preventa: true,
    activo: true,
  },
  {
    id: 'p8',
    nombre: 'Pin "Perro Sucio"',
    precio: 15000,
    imagen: '/tienda/Pin-perrosucio2.png',
    talles: [],
    stocks: [25],
    colores: ['Amarillo/negro'],
    preventa: true,
    activo: true,
  },
];

/* Completa cada variante con su id único (p1-S, p1-M, ... o p7-u).
   Si el producto tiene colores o coloresPorTalle, cada variante se lleva
   la lista de colores que le corresponde (para el selector del carrito). */
export const PRODUCTOS = BASE.map((p) => ({
  ...p,
  variantes: p.talles.length
    ? p.talles.map((talle, i) => ({
      id: `${p.id}-${talle}`,
      talle,
      stock: p.stocks[i] ?? 0,
      ...(p.colores || p.coloresPorTalle?.[talle]
        ? { colores: p.coloresPorTalle?.[talle] || p.colores || [] }
        : {}),
    }))
    : [
      {
        id: `${p.id}-u`,
        talle: null,
        stock: p.stocks[0] ?? 0,
        ...(p.colores ? { colores: p.colores } : {}),
      },
    ],
}));

/* Suma del stock de un producto (todas sus variantes). */
export function stockTotal(producto) {
  return producto.variantes.reduce((acc, v) => acc + v.stock, 0);
}

/* Busca un producto por id. */
export function buscarProducto(id) {
  return PRODUCTOS.find((p) => p.id === id) || null;
}

/* Busca una variante concreta dentro de un producto. */
export function buscarVariante(producto, varianteId) {
  if (!producto) return null;
  return producto.variantes.find((v) => v.id === varianteId) || null;
}

/* Colores disponibles de un producto/variante ([] si no aplica). */
export function coloresDeVariante(producto, varianteId) {
  const variante = buscarVariante(producto, varianteId);
  if (variante && Array.isArray(variante.colores) && variante.colores.length) {
    return variante.colores;
  }
  return (producto && producto.colores) || [];
}

/* ===== FORMATO DE MONEDA =====
   Costo de comercializar en COP: entero, sin decimales, separador de
   miles con punto. 80000 -> "$80.000" (no "$80.000,00").
   `Intl` con es-CO mete un espacio duro entre $ y el número
   ("$\u00a080.000"); se elimina con un replace para que quede
   pegado como en el resto del diseño. Se centraliza para que TODA
   la web use el mismo formato. */
const formatoCOP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function formatearPrecio(valor) {
  return formatoCOP.format(Number(valor) || 0).replace(/\u00a0/g, '');
}

/* ===== INTERRUPTOR DE PREVENTA =====
   true = todo el catálogo se muestra en preventa (sello + botón
   "Reservar"). false = venta normal. Por producto se puede forzar
   con `preventa` en BASE (ya está puesto en todos). */
export const PREVENTA = true;
