import { useEffect, useRef, useState } from 'react';
import './Retos.css';
import { CANCIONES } from './Musica';

/* ============================================================
   Retos — dos retos de la banda, cada uno con su cupón.
   ------------------------------------------------------------
   Se abren desde el submenú "Retos" del menú hamburguesa.
   No tienen relación con el Foro.

   - RETO 1 · Comparte una canción  → cupón TEJAS-CANCION10
   - RETO 2 · Comparte la web       → cupón TEJAS-WEB10

   Cada reto guarda su propio estado en localStorage
   (CLAVE_RETO1 / CLAVE_RETO2), así el cupón sigue visible
   al volver a abrir la página. Completar uno NO desbloquea
   el otro.

   Flujo de cada reto:
   1. El usuario comparte (Web Share API en celular) o copia
      el enlace (alternativa).
   2. Pulsa "Ya compartí · Reclamar cupón" → se revela el cupón.
   3. El cupón se copia o se canjea por WhatsApp con el mensaje
      ya escrito. El descuento se valida cuando la banda recibe
      la captura o el enlace de la publicación: abrir el menú
      de compartir o copiar el enlace por sí solo no valida nada.
   ============================================================ */

/* Claves de persistencia del estado de cada reto. */
export const CLAVE_RETO1 = 'lostejas-reto1';
export const CLAVE_RETO2 = 'lostejas-reto2';

/* Cupones de cada reto. */
const CUPON_1 = 'TEJAS-CANCION10';
const CUPON_2 = 'TEJAS-WEB10';

/* Contacto de pedidos de la banda (WhatsApp).
   Es el mismo número del panel de Contactos (Contacto 1). */
const WHATS_PEDIDOS = '573136335587';

/* Dominio público principal de la app. Se toma del navegador
   (así funciona igual en Vercel, en local o con dominio propio) y
   cae en la URL canónica de producción si no existe window. */
function urlDeLaWeb() {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    const origen = window.location.origin;
    if (origen && origen !== 'null') return origen;
  }
  return 'https://los-tejas.vercel.app';
}

/* Lee el estado guardado de un reto: 'sí' = cupón desbloqueado. */
function leerEstado(clave) {
  try {
    return localStorage.getItem(clave) === 'si';
  } catch (e) {
    return false;
  }
}

/* Guarda el estado del reto. */
function guardarEstado(clave) {
  try {
    localStorage.setItem(clave, 'si');
  } catch (e) {
    /* Sin localStorage: el cupón dura hasta recargar. */
  }
}

/* Enlace de YouTube de una canción (se reutiliza el youtubeId). */
function enlaceCancion(cancion) {
  return `https://www.youtube.com/watch?v=${cancion.youtubeId}`;
}

/* Enlace de WhatsApp con el mensaje del canje ya escrito. */
function enlaceCanje(cupon, reto) {
  const texto =
    `Hola Los Tejas Punk, quiero canjear mi cupón ${cupon} ` +
    `del ${reto}. Adjunto la captura de la publicación.`;
  return `https://wa.me/${WHATS_PEDIDOS}?text=${encodeURIComponent(texto)}`;
}



/* ============================================================
   Piezas visuales de los mini afiches
   ============================================================ */

/* Vinilo para el reto de música. */
const Vinilo = () => (
  <svg
    className="reto-icono"
    viewBox="0 0 120 120"
    role="img"
    aria-label="Vinilo"
  >
    <circle cx="60" cy="60" r="54" fill="#111" stroke="#22c55e" strokeWidth="3" />
    <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="36" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="28" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="18" fill="#e52521" />
    <circle cx="60" cy="60" r="4" fill="#0a0a0a" />
    <path d="M60 6v10" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/* Megáfono para el reto de la web. */
const Megafono = () => (
  <svg
    className="reto-icono"
    viewBox="0 0 120 120"
    role="img"
    aria-label="Megáfono"
  >
    <path
      d="M22 54v18a6 6 0 0 0 6 6h8l38 20V28L36 48h-8a6 6 0 0 0-6 6z"
      fill="#0a0a0a"
      stroke="#22c55e"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M74 46c6 4 6 20 0 24" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
    <path d="M84 38c10 7 10 33 0 40" fill="none" stroke="#e52521" strokeWidth="3" strokeLinecap="round" />
    <rect x="36" y="78" width="12" height="18" rx="3" fill="#22c55e" />
  </svg>
);

/* Sello "10 %" que aparece al desbloquear el cupón. */
const SelloDescuento = () => (
  <span className="reto-sello" aria-label="10 por ciento de descuento">
    <strong>10&nbsp;%</strong>
    <small>DCTO</small>
  </span>
);

/* ============================================================
   Bloque del cupón: código + copiar + canjear por WhatsApp
   ============================================================ */
function Cupon({ codigo, reto, onAviso }) {
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      onAviso('¡Cupón copiado!');
    } catch (e) {
      onAviso(`Copiá este código: ${codigo}`);
    }
  };

  return (
    <div className="reto-cupon">
      <SelloDescuento />
      <p className="reto-cupon-titulo">Tu cupón</p>
      <code className="reto-cupon-codigo">{codigo}</code>
      <div className="reto-acciones">
        <button type="button" className="reto-btn reto-btn--claro" onClick={copiar}>
          Copiar cupón
        </button>
        <a
          className="reto-btn reto-btn--verde"
          href={enlaceCanje(codigo, reto)}
          target="_blank"
          rel="noreferrer noopener"
        >
          Canjear por WhatsApp
        </a>
      </div>
      <p className="reto-aviso-legal">
        El descuento se valida al enviar por WhatsApp una captura o el enlace de tu
        publicación. Copiar el enlace o abrir el menú de compartir no completa el reto.
      </p>
    </div>
  );
}

/* ============================================================
   Panel de un reto
   ============================================================ */
function Retos({ reto, onClose }) {
  const esCancion = reto === 'cancion';
  const clave = esCancion ? CLAVE_RETO1 : CLAVE_RETO2;
  const codigo = esCancion ? CUPON_1 : CUPON_2;
  const nombreReto = esCancion ? 'Reto 1 · Comparte una canción' : 'Reto 2 · Comparte la web';

  const dialogRef = useRef(null);

  /* Abre el modal nativo usando showModal() */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  /* Manejo de cierre cuando el usuario presiona Escape o se cierra el dialog */
  const handleCancel = (e) => {
    e.preventDefault();
    if (onClose) onClose();
  };

  /* Cupón desbloqueado (persistido en el navegador). */
  const [desbloqueado, setDesbloqueado] = useState(() => leerEstado(clave));

  /* Canción elegida (solo reto 1): índice en CANCIONES. */
  const [indice, setIndice] = useState(0);

  /* Aviso temporal: "Enlace copiado", "Cupón copiado", etc.
     El timer se guarda para cancelarlo al cerrar el panel (sin fugas). */
  const [aviso, setAviso] = useState(null);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  const mostrarAviso = (texto) => {
    setAviso(texto);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAviso(null), 2500);
  };

  /* Enlace a compartir según el reto. */
  const cancion = CANCIONES[indice];
  const enlace = esCancion ? enlaceCancion(cancion) : urlDeLaWeb();
  const tituloCompartir = esCancion
    ? `${cancion.titulo} — Los Tejas Punk`
    : 'Los Tejas Punk';

  /* Compartir: Web Share API en celular; si no hay, avisa de copiar. */
  const compartir = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: tituloCompartir, url: enlace });
        mostrarAviso('¡Gracias por compartir! Ya podés reclamar tu cupón.');
        return;
      } catch (e) {
        /* El usuario canceló o el navegador falló: caemos a copiar. */
      }
    }
    copiarEnlace();
  };

  /* Alternativa: copiar el enlace al portapapeles. */
  const copiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      mostrarAviso('Enlace copiado. Pegalo donde quieras compartirlo.');
    } catch (e) {
      mostrarAviso(`Copiá este enlace: ${enlace}`);
    }
  };

  /* Reclamar cupón: solo aquí se desbloquea y se guarda. */
  const reclamar = () => {
    setDesbloqueado(true);
    guardarEstado(clave);
  };

  return (
    <dialog
      ref={dialogRef}
      id={esCancion ? 'reto-cancion' : 'reto-web'}
      className="reto-panel"
      aria-labelledby="reto-titulo"
      onCancel={handleCancel}
    >
      {/* Cabecera con título y botón de cerrar */}
      <div className="reto-cabecera">
        <h2 id="reto-titulo" className="reto-titulo">
          {esCancion ? 'Comparte una canción' : 'Comparte la web'}
        </h2>
        <button type="button" className="reto-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      {/* Mini afiche: icono propio + texto del reto */}
      <div className="reto-afiche">
        {esCancion ? <Vinilo /> : <Megafono />}
        <div className="reto-afiche-texto">
          <p className="reto-etiqueta">{nombreReto}</p>
          <p className="reto-descripcion">
            {esCancion
              ? 'Comparte una canción de Los Tejas Punk y gana un 10 % de descuento en la tienda'
              : 'Comparte la web de Los Tejas Punk en tus redes y gana un 10 % de descuento en la tienda'}
          </p>
        </div>
      </div>

      {/* Elegir canción (solo reto 1) */}
      {esCancion && (
        <div className="reto-canciones" role="radiogroup" aria-label="Elegí una canción">
          {CANCIONES.map((c, i) => (
            <button
              key={c.youtubeId}
              type="button"
              role="radio"
              aria-checked={i === indice}
              className={[
                'reto-cancion',
                i === indice ? 'reto-cancion--activa' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setIndice(i)}
            >
              <span className="reto-cancion-numero">{c.numero}</span>
              <span className="reto-cancion-titulo">{c.titulo}</span>
            </button>
          ))}
        </div>
      )}

      {/* Enlace que se comparte */}
      <p className="reto-enlace" title={enlace}>
        {enlace}
      </p>

      {/* Botones: compartir + alternativa de copiar */}
      <div className="reto-acciones">
        <button type="button" className="reto-btn reto-btn--rojo" onClick={compartir}>
          {esCancion ? 'Compartir canción' : 'Compartir la web'}
        </button>
        <button type="button" className="reto-btn" onClick={copiarEnlace}>
          Copiar enlace
        </button>
      </div>

      {aviso && (
        <p className="reto-feedback" role="status">
          {aviso}
        </p>
      )}

      {/* Reclamar cupón / cupón desbloqueado */}
      {!desbloqueado ? (
        <button type="button" className="reto-reclamar" onClick={reclamar}>
          Ya compartí · Reclamar cupón
        </button>
      ) : (
        <Cupon codigo={codigo} reto={nombreReto} onAviso={mostrarAviso} />
      )}
    </dialog>
  );
}

export default Retos;
