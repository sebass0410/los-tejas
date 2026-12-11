import './Contactos.css';
import { WHATSAPP_PEDIDOS } from '../datos/configTienda';

/* ============================================================
   Contactos — panel que se abre al pulsar la tarjeta "Contacto"
   de la barra de accesos (BarraDeTarjetas).
   ------------------------------------------------------------

   Organizado por lo que la gente quiere hacer:
   - ESCRIBIR A LA BANDA: email de contacto.
   - HABLAR POR WHATSAPP: dos números de la banda.
   - SEGUIR LA BANDA: canal de WhatsApp oficial.
   - REDES SOCIALES: Instagram, Facebook y YouTube.

   Todos los estilos comparten las variables de marca de
   App.css (rojo diablo, verde botella, amarillo llamarada).
   ============================================================ */

/* ✏️ EDITA AQUÍ los enlaces si cambian los correos o números. */
const CORREO = 'lostejaspunk@gmail.com';
const WHATSAPP_1 = '573136335587'; // 313 633 5587
const WHATSAPP_2 = '573146650557'; // 314 665 0557

/* Número al que se envía el comprobante. Sale de la MISMA variable de
   entorno que el pedido (REACT_APP_WHATSAPP_PEDIDOS), sin duplicarlo. */
const COMPROBANTE_WHATSAPP = `https://wa.me/${WHATSAPP_PEDIDOS}?text=${encodeURIComponent(
  '¡Hola Los Tejas Punk! Les envío el comprobante de mi pedido. 🎸'
)}`;

/* Enlaces de redes (✏️ reemplaza los xxx por las URLs reales). */
const REDES = [
  {
    nombre: 'Instagram',
    url: 'https://www.instagram.com/los_tejas_punk/',
    icono: (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.2" cy="6.8" r="1.4" fill="currentColor" />
      </svg>
    ),
  },
  {
    nombre: 'Facebook',
    url: 'https://www.facebook.com/LosTejas.punk/',
    icono: (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          d="M14 8.5V7c0-.8.2-1.2 1.3-1.2H17V3h-2.5C11.6 3 10 4.8 10 7v1.5H8v3h2V21h4v-9.5h2.7l.3-3h-3z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    nombre: 'YouTube',
    url: 'https://www.youtube.com/@lostejaspunk',
    icono: (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 9.2V14.8L15 12z" fill="currentColor" />
      </svg>
    ),
  },
];

/* Íconos propios de cada contacto, para distinguirlos entre sí y
   del logo oficial de WhatsApp (que solo vive en el botón flotante
   verde de la esquina). Mismo tamaño 22px y trazo de la casa. */

/* Contacto 1: burbuja de chat con tres puntos (escriben y responden). */
const IconoBurbuja = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path
      d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-5 4.2V17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="8.2" cy="10.5" r="1.3" fill="currentColor" />
    <circle cx="12" cy="10.5" r="1.3" fill="currentColor" />
    <circle cx="15.8" cy="10.5" r="1.3" fill="currentColor" />
  </svg>
);

/* Contacto 2: tarjeta de contacto con silueta de persona. */
const IconoTarjeta = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <rect
      x="2.5"
      y="5"
      width="19"
      height="14"
      rx="2.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
    <path
      d="M10 5v14"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <circle cx="6.6" cy="10.5" r="1.9" fill="currentColor" />
    <path
      d="M3.8 16.5c.4-1.7 1.5-2.6 2.8-2.6s2.4.9 2.8 2.6z"
      fill="currentColor"
    />
    <path d="M13.5 9.5h5M13.5 12.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

function Contactos({ onClose }) {
  return (
    <section
      id="contactos"
      className="contactos-panel"
      aria-labelledby="contactos-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título y botón para volver a la home */}
      <div className="contactos-cabecera">
        <h2 id="contactos-titulo" className="contactos-titulo">
          Contacto
        </h2>
        <button type="button" className="contactos-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      <p className="contactos-sub">¿Armamos un toque?</p>

      <p className="contactos-intro">
        Si quieres llevar a <strong>Los Tejas Punk</strong> a tu ciudad,
        cuéntanos la fecha, el lugar y el nombre del evento.
      </p>

      {/* ===== ESCRIBIR A LA BANDA: correo ===== */}
      <a
        className="contactos-tarjeta contactos-tarjeta--correo"
        href={`mailto:${CORREO}?subject=Contratación Los Tejas Punk`}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M3.5 6.5L12 13l8.5-6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="contactos-tarjeta-texto">
          <strong>Invítanos a tocar</strong>
          <small>{CORREO}</small>
        </span>
      </a>

      {/* ===== HABLAR POR WHATSAPP: dos números + canal oficial ===== */}
      <div className="contactos-grupo">
        <a
          className="contactos-tarjeta"
          href={`https://wa.me/${WHATSAPP_1}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          <IconoBurbuja />
          <span className="contactos-tarjeta-texto">
            <strong>Contacto 1</strong>
            <small>WhatsApp · 313 633 5587</small>
          </span>
        </a>

        <a
          className="contactos-tarjeta"
          href={`https://wa.me/${WHATSAPP_2}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          <IconoTarjeta />
          <span className="contactos-tarjeta-texto">
            <strong>Contacto 2</strong>
            <small>WhatsApp · 314 665 0557</small>
          </span>
        </a>

        {/* Envío del comprobante de pedidos: mismo número configurado
            en la tienda (REACT_APP_WHATSAPP_PEDIDOS). */}
        <a
          className="contactos-tarjeta"
          href={COMPROBANTE_WHATSAPP}
          target="_blank"
          rel="noreferrer noopener"
        >
          <IconoBurbuja />
          <span className="contactos-tarjeta-texto">
            <strong>Enviar comprobante</strong>
            <small>Pedidos de la tienda · WhatsApp</small>
          </span>
        </a>

      </div>

      {/* ===== REDES SOCIALES ===== */}
      <div className="contactos-redes">
        {REDES.map((red) => (
          <a
            key={red.nombre}
            className="contactos-red"
            href={red.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`${red.nombre} de Los Tejas Punk`}
          >
            {red.icono}
            <span>{red.nombre}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

export default Contactos;
