/* ============================================================
   FIRMA DE WEBHOOKS DE MERCADO PAGO
   ------------------------------------------------------------
   Mercado Pago firma cada webhook con HMAC-SHA256 del "manifest":

       manifest = `${data.id};${x-request-id};${ts};`

   - `data.id` viene en la QUERY STRING (no en el body).
   - `x-request-id` viene en el HEADER x-request-id (si falta = "").
   - `ts` viene en el header x-signature: "ts=...,v1=..." y está en
     segundos (no ms).
   - El `;` FINAL es parte del manifest: sin él, nunca coincide.
   - Se compara con timingSafeEqual (no con ===).

   Algoritmo tomado de la documentación oficial de Mercado Pago
   (ejemplos Python/PHP/Go). Se implementa en Node con node:crypto.
   ============================================================ */

'use strict';

const crypto = require('crypto');

/* Extrae ts y v1 del header x-signature. */
function parsearFirma(header) {
  if (!header || typeof header !== 'string') return null;
  const partes = header.split(',');
  let ts = null;
  let v1 = null;
  for (const parte of partes) {
    const [clave, valor] = parte.split('=');
    if (!clave || valor === undefined) continue;
    const k = clave.trim();
    const v = valor.trim();
    if (k === 'ts') ts = v;
    else if (k === 'v1') v1 = v;
  }
  if (!ts || !v1) return null;
  return { ts, v1 };
}

/* Comprueba la firma. `dataId` es el id del recurso notificado (query
   string `data.id`), `requestId` el header `x-request-id`, y `secret`
   la clave secreta configurada en el panel de Mercado Pago. */
/* Comprueba la firma. `dataId` es el id del recurso notificado (query
   string `data.id`), `requestId` el header `x-request-id`, y `secret`
   la clave secreta configurada en el panel de Mercado Pago.

   Formato OFICIAL del manifest (Mercado Pago, "Without SDKs"):
     id:[data.id];request-id:[x-request-id];ts:[ts];
   - prefijo `id:` (no solo el valor),
   - `data.id` en minúsculas,
   - si `data.id` o `x-request-id` NO vienen, ese campo se OMITE
     del manifest (no se deja vacío),
   - `ts:` siempre va,
   - el `;` final es parte del manifest. */
function construirManifest({ dataId, requestId, ts }) {
  const partes = [];
  const id = String(dataId || '').toLowerCase();
  if (id) partes.push(`id:${id}`);
  if (requestId) partes.push(`request-id:${requestId}`);
  partes.push(`ts:${ts}`);
  return `${partes.join(';')};`;
}

function validarFirma({ header, requestId, dataId, secret }) {
  if (!secret) {
    /* Sin secreto configurado no se puede validar: se rechaza, no se acepta. */
    return { ok: false, motivo: 'MP_WEBHOOK_SECRET no configurado' };
  }
  const firma = parsearFirma(header);
  if (!firma) return { ok: false, motivo: 'x-signature ausente o malformado' };

  const manifest = construirManifest({ dataId, requestId, ts: firma.ts });
  const esperado = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  const recibido = String(firma.v1 || '').toLowerCase();

  /* Validar formato hex antes de convertir (un valor no-hex haría
     Buffer.from devolver un buffer vacío o parcial). */
  if (!/^[0-9a-f]{64}$/.test(recibido)) {
    return { ok: false, motivo: 'v1 no es un HMAC-SHA256 hex válido' };
  }

  /* timingSafeEqual exige buffers de igual longitud. */
  const a = Buffer.from(esperado, 'hex');
  const b = Buffer.from(recibido, 'hex');
  if (a.length !== b.length) {
    return { ok: false, motivo: 'longitud de firma distinta' };
  }
  const ok = crypto.timingSafeEqual(a, b);
  return { ok, motivo: ok ? 'firma válida' : 'firma no coincide', manifest };
}

module.exports = { validarFirma, parsearFirma, construirManifest };
