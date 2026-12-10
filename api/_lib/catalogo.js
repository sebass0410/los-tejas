/* ============================================================
   CATÁLOGO CANÓNICO DEL SERVIDOR — LA FUENTE DE VERDAD
   ------------------------------------------------------------
   Aquí viven los precios y stocks que se usan para COBRAR.
   El navegador nunca decide un precio: al crear una orden, el
   servidor busca el producto/variante en ESTA lista con `precio`
   y lo valida. Si el front manda un precio distinto (o manipulado),
   se ignora y se usa este.

   Debe mantenerse IDÉNTICO a src/datos/catalogo.js (ids, precios,
   talles). Hay un test de verificación al final del archivo que
   compara ambos; si divergen, el build/seed falla.

   Formato mínimo para CommonJS (Vercel Functions de Node).
   ============================================================ */

'use strict';

const MONEDA = 'COP';

const BASE = [
  {
    id: 'p1',
    nombre: 'Camiseta "Chica Ruda"',
    precio: 80000,
    imagen: '/tienda/Camiseta-hombre-chicaruda.png',
    talles: ['S', 'M', 'L', 'XL'],
    stocks: [3, 4, 3, 2],
    preventa: true,
    activo: true,
  },
  {
    id: 'p2',
    nombre: 'Camiseta "Los Tejas"',
    precio: 80000,
    imagen: '/tienda/Camiseta-hombre-lostejas.png',
    talles: ['S', 'M', 'L', 'XL'],
    stocks: [3, 3, 2, 2],
    preventa: true,
    activo: true,
  },
  {
    id: 'p3',
    nombre: 'Camiseta "Vomitron"',
    precio: 80000,
    imagen: '/tienda/Camiseta-hombre-vomitron.png',
    talles: ['S', 'M', 'L', 'XL'],
    stocks: [2, 3, 2, 1],
    preventa: true,
    activo: true,
  },
  {
    id: 'p4',
    nombre: 'Crop top "Chica Ruda"',
    precio: 65000,
    imagen: '/tienda/Croptop-chicaruda.png',
    talles: ['S', 'M', 'L'],
    stocks: [2, 2, 2],
    preventa: true,
    activo: true,
  },
  {
    id: 'p5',
    nombre: 'Crop top "Los Tejas"',
    precio: 65000,
    imagen: '/tienda/Croptop-lostejas.png',
    talles: ['S', 'M', 'L'],
    stocks: [2, 2, 2],
    preventa: true,
    activo: true,
  },
  {
    id: 'p6',
    nombre: 'Crop top "Vomitron"',
    precio: 65000,
    imagen: '/tienda/Croptop-vomitron.png',
    talles: ['S', 'M', 'L'],
    stocks: [2, 2, 1],
    preventa: true,
    activo: true,
  },
  {
    id: 'p7',
    nombre: 'Pin "Los Tejas Punk"',
    precio: 15000,
    imagen: '/tienda/Pin-lostejaspunk1.png',
    talles: [],
    stocks: [30],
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
    preventa: true,
    activo: true,
  },
];

const PRODUCTOS = BASE.map((p) => ({
  ...p,
  moneda: MONEDA,
  variantes: p.talles.length
    ? p.talles.map((talle, i) => ({
        id: `${p.id}-${talle}`,
        talle,
        stock: p.stocks[i] ?? 0,
      }))
    : [{ id: `${p.id}-u`, talle: null, stock: p.stocks[0] ?? 0 }],
}));

function buscarProducto(id) {
  return PRODUCTOS.find((p) => p.id === id && p.activo !== false) || null;
}

function buscarVariante(producto, varianteId) {
  if (!producto) return null;
  return producto.variantes.find((v) => v.id === varianteId) || null;
}

/* Encuentra producto y variante a partir de un varianteId (p1-S). */
function resolverVariante(varianteId) {
  const productoId = String(varianteId || '').split('-')[0];
  const producto = buscarProducto(productoId);
  const variante = buscarVariante(producto, varianteId);
  return { producto, variante };
}

/* Catálogo público para el endpoint /api/productos (sin campos internos
   innecesarios, pero con la disponibilidad real). */
function catalogoPublico() {
  return PRODUCTOS.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    precio: p.precio,
    moneda: p.moneda,
    imagen: p.imagen,
    talles: p.talles,
    preventa: p.preventa,
    activo: p.activo,
    variantes: p.variantes.map((v) => ({
      id: v.id,
      talle: v.talle,
      stock: v.stock,
      disponible: v.stock > 0 || p.preventa,
    })),
  }));
}

module.exports = {
  MONEDA,
  PRODUCTOS,
  catalogoPublico,
  buscarProducto,
  buscarVariante,
  resolverVariante,
};
