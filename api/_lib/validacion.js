/* ============================================================
   VALIDACIÓN DE ENTRADA
   ------------------------------------------------------------
   Validación manual (sin dependencias) para mantener el backend
   liviano en las funciones de Vercel. Cada función valida MUY
   explícitamente lo que entra, y rechaza lo que no cumple con
   un 400 claro.

   Regla de oro: los PRECIOS nunca vienen del cliente. Aquí solo se
   acepta QUÉ producto, QUÉ variante y CUÁNTA cantidad. El precio se
   calcula en el servidor con la tabla productos/variantes.
   ============================================================ */

'use strict';

const { ErrorHttp } = require('./env');

const MAX_ITEMS = 30;
const MAX_CANTIDAD_POR_ITEM = 10;

function esTexto(valor, min = 1, max = 200) {
  return typeof valor === 'string' && valor.trim().length >= min && valor.trim().length <= max;
}

function esCorreo(valor) {
  return typeof valor === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim());
}

/* Normaliza el cuerpo de la petición: debe ser un objeto JSON. */
function leerCuerpo(req) {
  let cuerpo = req.body;
  if (typeof cuerpo === 'string') {
    try {
      cuerpo = JSON.parse(cuerpo);
    } catch (e) {
      throw new ErrorHttp(400, 'El cuerpo de la petición no es JSON válido.');
    }
  }
  if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    throw new ErrorHttp(400, 'El cuerpo de la petición debe ser un objeto JSON.');
  }
  return cuerpo;
}

/* Valida el comprador: nombre, correo obligatorios; el resto opcional. */
function validarComprador(comprador) {
  if (!comprador || typeof comprador !== 'object') {
    throw new ErrorHttp(400, 'Faltan los datos del comprador.');
  }
  const { nombre, correo, telefono, direccion, ciudad, departamento } = comprador;
  if (!esTexto(nombre, 2, 120)) {
    throw new ErrorHttp(400, 'El nombre del comprador no es válido.');
  }
  if (!esCorreo(correo)) {
    throw new ErrorHttp(400, 'El correo del comprador no es válido.');
  }
  if (telefono !== undefined && telefono !== '' && !esTexto(String(telefono), 7, 20)) {
    throw new ErrorHttp(400, 'El teléfono no es válido.');
  }
  return {
    nombre: nombre.trim(),
    correo: correo.trim().toLowerCase(),
    telefono: telefono ? String(telefono).trim() : '',
    direccion: direccion ? String(direccion).trim().slice(0, 240) : '',
    ciudad: ciudad ? String(ciudad).trim().slice(0, 100) : '',
    departamento: departamento ? String(departamento).trim().slice(0, 100) : '',
  };
}

/* Valida los ítems del carrito: [{ varianteId, cantidad, ... }].
   Los campos nombre/precio que pueda mandar el front se DESCARTAN. */
function validarItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ErrorHttp(400, 'El carrito está vacío.');
  }
  if (items.length > MAX_ITEMS) {
    throw new ErrorHttp(400, `El carrito no puede tener más de ${MAX_ITEMS} ítems.`);
  }
  const limpios = items.map((it) => {
    if (!it || typeof it !== 'object') {
      throw new ErrorHttp(400, 'Hay un ítem inválido en el carrito.');
    }
    const varianteId = String(it.varianteId || '').trim();
    if (!/^[a-z0-9]+-[a-zA-Z0-9]+$/i.test(varianteId)) {
      throw new ErrorHttp(400, `Variante inválida: ${varianteId || '(vacía)'}.`);
    }
    const cantidad = Number(it.cantidad);
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      throw new ErrorHttp(400, 'La cantidad de un ítem debe ser un entero mayor que 0.');
    }
    if (cantidad > MAX_CANTIDAD_POR_ITEM) {
      throw new ErrorHttp(
        400,
        `No se pueden pedir más de ${MAX_CANTIDAD_POR_ITEM} unidades de un mismo ítem.`
      );
    }
    return { varianteId, cantidad };
  });

  /* Colapsa duplicados de la misma variante sumando cantidades. */
  const porVariante = new Map();
  for (const it of limpios) {
    porVariante.set(it.varianteId, (porVariante.get(it.varianteId) || 0) + it.cantidad);
  }
  return [...porVariante.entries()].map(([varianteId, cantidad]) => {
    if (cantidad > MAX_CANTIDAD_POR_ITEM) {
      throw new ErrorHttp(
        400,
        `No se pueden pedir más de ${MAX_CANTIDAD_POR_ITEM} unidades de ${varianteId}.`
      );
    }
    return { varianteId, cantidad };
  });
}

module.exports = { leerCuerpo, validarComprador, validarItems };
