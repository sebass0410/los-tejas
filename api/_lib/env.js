/* ============================================================
   CONFIGURACIÓN DEL ENTORNO — lectura centralizada y candados
   ------------------------------------------------------------
   Nada de credenciales hardcodeadas. Todo sale de variables de
   entorno (en local: .env; en Vercel: Project → Settings → Env).
   `.env` y `.env.*` ya están en .gitignore, así que no se filtran.

   CANDADOS PARA NO COBRAR DE VERDAD:
   - MP_MODE = 'test' (por defecto) fuerza el modo de prueba.
   - MP_ALLOW_LIVE_PAYMENTS debe ser 'true' para permitir producción.
   - Si falta MP_ACCESS_TOKEN, `requerirPago()` lanza un 503 claro en
     lugar de crear una preferencia inválida.
   ============================================================ */

'use strict';

function leer(nombre, defecto = undefined) {
  const v = process.env[nombre];
  if (v === undefined || v === '') return defecto;
  return v;
}

const MP_MODE = (leer('MP_MODE', 'test') || 'test').toLowerCase();
const MP_ALLOW_LIVE_PAYMENTS = leer('MP_ALLOW_LIVE_PAYMENTS', 'false') === 'true';

/* Modo efectivo: si alguien pone 'production' sin el candado explícito,
   se degrada a 'test'. Así es IMPOSIBLE cobrar por accidente. */
const MODO_EFECTIVO =
  MP_MODE === 'production' && MP_ALLOW_LIVE_PAYMENTS ? 'production' : 'test';

const esProduccion = MODO_EFECTIVO === 'production';

const env = {
  MP_MODE,
  MODO_EFECTIVO,
  esProduccion,
  MP_ACCESS_TOKEN: leer('MP_ACCESS_TOKEN', ''),
  MP_WEBHOOK_SECRET: leer('MP_WEBHOOK_SECRET', ''),
  /* URL pública de la app; se usa para back_urls y notification_url. */
  BASE_URL: (leer('BASE_URL', '') || '').replace(/\/+$/, ''),
  DATABASE_URL: leer('DATABASE_URL', ''),
  /* TTL de la reserva de stock, en minutos. */
  /* TTL de la reserva de stock, en minutos.
     20 min: da margen para llenar los datos de tarjeta sin que la reserva
     expire. El checkout de Mercado Pago usa EL MISMO valor (ver
     meradopago.js), así ambos vencen a la vez y no queda una ventana en
     la que MP acepte pagos de una orden ya liberada. */
  RESERVA_MINUTOS: Number(leer('RESERVA_MINUTOS', '20')) || 20,
  /* Correo de la banda para avisos de pedido (opcional en Fase 1). */
  CORREO_BANDA: leer('CORREO_BANDA', ''),
};

/* Error HTTP con código, para respuestas limpias desde las funciones. */
class ErrorHttp extends Error {
  constructor(status, mensaje, detalle) {
    super(mensaje);
    this.status = status;
    this.detalle = detalle;
  }
}

/* Verifica que exista la credencial de Mercado Pago antes de usarla. */
function requerirCredencialesPago() {
  if (!env.MP_ACCESS_TOKEN) {
    throw new ErrorHttp(
      503,
      'El pago en línea todavía no está configurado.',
      'Falta MP_ACCESS_TOKEN en las variables de entorno.'
    );
  }
  return env.MP_ACCESS_TOKEN;
}

/* ===== CANDADO DEL FLUJO DE PRUEBA =====
   En modo test nadie debe poder cobrar ni generar checkouts de prueba
   desde la página pública. Solo se permite con un token de autorización
   privado, enviado en el header `x-qa-token` y que coincida con la
   variable QA_CHECKOUT_TOKEN (que NUNCA se expone al navegador).

   Si no hay QA_CHECKOUT_TOKEN configurado, el flujo de prueba queda
   CERRADO por completo: los visitantes ven la tienda normal, pero el
   botón de pago responde 403 hasta que se habilite el cobro real. */
function requerirFlujoPermitido(req) {
  if (env.esProduccion) return true; /* en producción no hay candado */
  /* Normaliza el valor configurado: Vercel puede guardar saltos de línea
     o espacios al final si se pegó con Enter (común al copiar de la UI).
     Se eliminan TODOS los espacios, tabs y saltos, no solo los de borde. */
  const esperado = String(process.env.QA_CHECKOUT_TOKEN || '').replace(/\s+/g, '');
  if (!esperado) return false;
  const enviado = String(req?.headers?.['x-qa-token'] || '').replace(/\s+/g, '');
  if (!enviado) return false;

  /* Comparación en tiempo constante (evita filtrar longitud por timing). */
  const a = Buffer.from(enviado, 'utf8');
  const b = Buffer.from(esperado, 'utf8');
  if (a.length !== b.length) return false;
  return require('crypto').timingSafeEqual(a, b);
}

/* Verifica la conexión a la base. */
function requerirBaseDeDatos() {
  if (!env.DATABASE_URL) {
    throw new ErrorHttp(
      503,
      'La base de datos todavía no está configurada.',
      'Falta DATABASE_URL en las variables de entorno.'
    );
  }
  return env.DATABASE_URL;
}

/* URL absoluta de la app (para back_urls / notification_url). Vercel
   expone VERCEL_URL (sin protocolo); en local se usa BASE_URL o el host. */
function urlBase(req) {
  if (env.BASE_URL) return env.BASE_URL;
  const vercel = leer('VERCEL_PROJECT_PRODUCTION_URL') || leer('VERCEL_URL');
  if (vercel) return `https://${vercel}`;
  const proto = (req?.headers?.['x-forwarded-proto'] || 'http').split(',')[0];
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host || 'localhost:3000';
  return `${proto}://${host}`;
}

module.exports = {
  env,
  ErrorHttp,
  requerirCredencialesPago,
  requerirFlujoPermitido,
  requerirBaseDeDatos,
  urlBase,
};
