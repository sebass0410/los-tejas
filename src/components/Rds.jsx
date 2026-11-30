import './Rds.css';

/* ============================================================
   Rds — Redes Sociales
   ------------------------------------------------------------
   Muestra SOLO los iconos: el `nombre` de cada red se usa como
   etiqueta accesible (aria-label + title), no se pinta.
   Para añadir una red: una línea más en ICONOS_REDES con su URL.
   ============================================================ */

/* --- Iconos de marca (trazo grueso, estilo stencil como BarraDeTarjetas) --- */

const InstagramIcon = () => (
 <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
    <rect x="7" y="7" width="34" height="34" rx="11" fill="none" stroke="currentColor" strokeWidth="3.4" />
    <circle cx="24" cy="24" r="9" fill="none" stroke="currentColor" strokeWidth="3.4" />
    <circle cx="34.2" cy="13.8" r="2.4" fill="currentColor" />
 </svg>
);

const FacebookIcon = () => (
 <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
    <path
      d="M29 6h-4.5C20.4 6 18 8.4 18 12.5V18H13v7h5v17h7V25h5.6l1.2-7H25v-4.6c0-1.3.6-2 2-2h3z"
      fill="currentColor"
    />
 </svg>
);

const YoutubeIcon = () => (
 <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
    <rect x="5" y="11" width="38" height="26" rx="8" fill="none" stroke="currentColor" strokeWidth="3.4" />
    <path d="M21 18.5l10 5.5-10 5.5z" fill="currentColor" />
 </svg>
);

const SoundcloudIcon = () => (
 <svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true">
    <path
      d="M4 30v-6M9 31v-9M14 32V19M19 32V15M24 32V13"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M26 32V17c1.8-3 4.6-4.6 7.6-4.6 4.6 0 8.4 3.4 9.2 7.9.7.3 1.2 1 1.2 1.9 0 1-0.7 1.8-1.7 1.9V32z"
      fill="currentColor"
    />
 </svg>
);

/* Catálogo de redes: nombre = etiqueta accesible, no texto visible.
   El orden de este array es el orden en pantalla. */
export const ICONOS_REDES = [
  {
    id: 'instagram',
    nombre: 'Instagram',
    url: 'https://www.instagram.com/los_tejas_punk?utm_source=ig_web_button_share_sheet&stkn=ZDNlZDc0MzIxNw==',
    Icon: InstagramIcon,
  },
  {
    id: 'facebook',
    nombre: 'Facebook',
    url: 'https://www.facebook.com/LosTejas.punk/',
    Icon: FacebookIcon,
  },
  {
    id: 'youtube',
    nombre: 'YouTube',
    url: 'https://www.youtube.com/@lostejaspunk',
    Icon: YoutubeIcon,
  },
  {
    id: 'soundcloud',
    nombre: 'Soundcloud',
    url: 'https://soundcloud.com/lostejaspunk',
    Icon: SoundcloudIcon,
  },
];

function Rds({ redes = ICONOS_REDES }) {
  return (
    <nav className="rds" aria-label="Redes sociales">
      {redes.map(({ id, nombre, url, Icon }) => (
        <a
          key={id}
          className={`rds-link rds-link--${id}`}
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={nombre}
          title={nombre}
        >
          <Icon />
        </a>
      ))}
    </nav>
  );
}

export default Rds;
