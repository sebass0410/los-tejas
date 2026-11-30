import './BarraDeTarjetas.css';

/* ============================================================
   Barra de tarjetas — accesos rápidos de la home
   ------------------------------------------------------------
   Los iconos, los datos y la maquetación de la fila viven aquí.
   Las tarjetas son solo visuales: NO llevan a ningún sitio mientras
   su `url` esté vacío. Cuando exista el destino real basta con
   rellenar la `url` y se vuelven enlaces automáticamente.
   ============================================================ */

/* Iconos en SVG trazo (estilo stencil de la referencia).
   El color lo heredan de la tarjeta vía `currentColor`. */

const PeopleIcon = () => (
 <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
    <circle cx="24" cy="14" r="7" fill="currentColor" />
    <path d="M9 40c0-8 6-13 15-13s15 5 15 13z" fill="currentColor" />
    <circle cx="9" cy="17" r="5.4" fill="currentColor" />
    <circle cx="39" cy="17" r="5.4" fill="currentColor" />
    <path d="M2 40c0-6 3.5-9.5 8-10-2.2 3-3 6.4-3 10z" fill="currentColor" />
    <path d="M46 40c0-6-3.5-9.5-8-10 2.2 3 3 6.4 3 10z" fill="currentColor" />
 </svg>
);

const CalendarIcon = () => (
 <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
    <rect x="6" y="9" width="36" height="33" rx="4" fill="none" stroke="currentColor" strokeWidth="3.4" />
    <path d="M6 19h36" stroke="currentColor" strokeWidth="3.4" />
    <path d="M15 4v9M33 4v9" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
    <rect x="13" y="24" width="6" height="6" fill="currentColor" />
    <rect x="23" y="24" width="6" height="6" fill="currentColor" />
    <rect x="33" y="24" width="4" height="6" fill="currentColor" />
    <rect x="13" y="33" width="6" height="4" fill="currentColor" />
    <rect x="23" y="33" width="6" height="4" fill="currentColor" />
 </svg>
);

const MailIcon = () => (
 <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
    <rect x="5" y="11" width="38" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="3.4" />
    <path d="M6 13l18 14 18-14" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
 </svg>
);

/* Globo de diálogo: acceso al Foro */
const ForumIcon = () => (
 <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
    <path
      d="M8 10h32a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H22l-9 8v-8H8a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinejoin="round"
    />
    <path d="M14 17h20M14 24h13" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
 </svg>
);

/* Bolsa de compras: acceso a la Tienda */
const ShopIcon = () => (
 <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
    <path
      d="M10 15h28l-2.6 24a3 3 0 0 1-3 2.6H15.6a3 3 0 0 1-3-2.6z"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinejoin="round"
    />
    <path d="M17 15a7 7 0 0 1 14 0" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
 </svg>
);

/* Guitarra "Flying V" amarilla: usamos public/guitarra.png en vez de un SVG.
   PUBLIC_URL respeta el "homepage" de package.json, así que la ruta funciona
   igual en desarrollo y en producción. Si cambias la imagen, basta recargar. */
const guitarraIcono = `${process.env.PUBLIC_URL}/guitarra.png`;

const GuitarIcon = () => (
 <img src={guitarraIcono} alt="" className="icono-guitarra" />
);

/* Cada tarjeta: label = texto visible, Icon = icono que muestra.
   El orden de este array es el orden en pantalla.
   `url` vacío (o ausente) = tarjeta sin destino: se pinta como div y
   no navega a ningún lado. Al rellenarlo, vuelve a ser un enlace. */
export const ICONOS_TARJETAS = [
  { id: 'nosotros', label: 'Nosotros', url: '', Icon: PeopleIcon },
  { id: 'musica', label: 'Música', url: '', Icon: GuitarIcon },
  { id: 'shows', label: 'Shows', url: '', Icon: CalendarIcon },
  { id: 'foro', label: 'Foro', url: '', Icon: ForumIcon },
  { id: 'tienda', label: 'Tienda', url: '', Icon: ShopIcon },
  { id: 'contacto', label: 'Contacto', url: '', Icon: MailIcon },
];

/* `onSelect(id)`: al pasar esta prop, las tarjetas sin `url` se vuelven
   botones que avisan de que las han pulsado (App decide qué abrir).

   `activa`: id de la sección que está ABIERTA en este momento.
   La tarjeta correspondiente se ilumina en rojo mientras su panel
   está visible, para que el usuario sepa dónde está parado. */
function BarraDeTarjetas({ tarjetas = ICONOS_TARJETAS, onSelect, activa }) {
  return (
    <>
      {/* El scroll horizontal con snap ya lo da el CSS, pero en móvil el gesto
         solo se siente si el navegador sabe que el eje X lo controlamos aquí
         (touch-action) y si el contenedor puede recibir foco con el teclado
         (tabIndex + aria-label). Sin esto, arrastrar el dedo sobre una tarjeta
             se queda "pegado" en muchos navegadores móviles. */}
         <div
        className="accesos-scroller"
        tabIndex={0}
        role="list"
        aria-label="Accesos rápidos (desliza para ver más)"
      >
      {tarjetas.map(({ id, label, url, Icon }) => {
        /* ¿Es esta la sección abierta? La tarjeta se enciende en rojo. */
        const encendida = activa === id;
        return url ? (
          <a
            key={id}
            className={`acceso-card${encendida ? ' acceso-card--activa' : ''}`}
            href={url}
            target="_blank"
            rel="noreferrer noopener"
          >
            <Icon />
            <span>{label}</span>
          </a>
        ) : onSelect ? (
          <button
            key={id}
            type="button"
            className={`acceso-card acceso-card--proximamente${encendida ? ' acceso-card--activa' : ''}`}
            onClick={() => onSelect(id)}
            aria-label={`Abrir sección ${label}`}
            aria-pressed={encendida}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ) : (
          <div key={id} className="acceso-card acceso-card--proximamente">
            <Icon />
            <span>{label}</span>
          </div>
        );
      })}
      </div>

      {/* Aviso de deslizamiento: SIEMPRE pegado a las tarjetas, dentro de este
          componente. Aunque App abra Música o Nosotros, el aviso no se mueve
          (el texto con neón lo estiliza .desliza-aviso en App.css). */}
      <p className="desliza-aviso">
        <span>Desliza para ver más</span>
      </p>
    </>
  );
}

export default BarraDeTarjetas;
