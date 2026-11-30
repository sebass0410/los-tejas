import { useState } from 'react';
import './Nosotros.css';

/* ============================================================
   Nosotros — sección que se abre al pulsar la tarjeta "Nosotros"
   de la barra de accesos (BarraDeTarjetas).
   ------------------------------------------------------------
   Cuatro bloques navegables con botones internos (pestañas):
     · Reseña            → quién es la banda
     · Integrantes       → los cinco músicos
     · Anécdotas         → historias del barrial
     · Influencias       → bandas que marcan el sonido
   Hereda las variables de marca de :root en App.css:
   --negro, --verde, --amarillo, --rojo, --fuente-titulo.
   ============================================================ */

/* Contenido de cada bloque: título del botón + cuerpo que pinta.
   Para cambiar textos basta editar este array. */
const BLOQUES = [
  {
    id: 'resena',
    label: 'Reseña',
    subtitulo: 'LOS TEJAS PUNK',
  },
  {
    id: 'integrantes',
    label: 'Integrantes',
    subtitulo: 'Los cinco de siempre',
  },
  {
    id: 'anecdotas',
    label: 'Anécdotas',
    subtitulo: 'Historias del sótano',
  },
  {
    id: 'influencias',
    label: 'Influencias',
    subtitulo: 'De donde viene el ruido',
  },
];

/* --- Reseña: párrafos de texto libre --- */
const RESENA = [
    'Cinco tipos, guitarras, amplificadores, bajo, batería, micrófonos, sudor y una cantidad poco saludable de gritos y ruido.',
  'Somos una banda que viene a sacudir cabezas, prender el escenario y dejar los parlantes ardiendo.',
  'No buscamos encajar. Buscamos sonar al mejor estilo de Los Tejas Punk.',
  'Porque el punk no se trata solamente de tres acordes y volumen al máximo. Se trata de actitud, libertad, amistad, irreverencia y hacer las cosas a nuestra manera.',
  'Somos Los Tejas. Y este es nuestro ruido.',
  ' Bienvenidos al desmadre.',
];

/* --- Integrantes: nombre, rol, detalle y foto (public/integrantes) --- */
const INTEGRANTES = [
  { nombre: 'Carlos Negru', rol: 'Cantante', detalle: 'La voz que grita los coros.', foto: '/integrantes/Carlos.jpg' },
  { nombre: 'Camilo Rolo', rol: 'Guitarra líder', detalle: 'Toca con su Flying V.', foto: '/integrantes/Camilo.jpg' },
  { nombre: 'Alex Angel', rol: 'Guitarra rítmica', detalle: 'Acordes sin adornos, puro pulso.', foto: '/integrantes/Alex.jpg' },
  { nombre: 'Sebass Coche', rol: 'Bajista', detalle: 'El bajo que sostiene el caos.', foto: '/integrantes/Sebas.jpg' },
  { nombre: 'Jhon Wisky', rol: 'Baterista', detalle: 'Rompe palillos show tras show.', foto: '/integrantes/Bryan.jpg' },
];

/* --- Anécdotas: historias con año y lugar, estilo diario de gira --- */
const ANECDOTAS = [
  {
    titulo: 'EL SOLO QUE NO FUE',
    texto: 'En la final de bandas organizada por El Rey Lagarto, llegó el momento de tocar “La Borrachera con Chapil” y darle con todo al solo de bajo, pero justo cuando iba a comenzar, ¡se desconectó la línea! 🎸 Fueron unos segundos de caos, cables por todos lados',
  },
  {
    titulo: 'El ampli de cuarenta watts fantasma',
    texto: 'En un show el ampli se apagó solo a mitad de un tema. Camilo le pegó un golpecito, volvió la luz y la gente lo festejó como si fuera parte del show.',
  },
  {
    titulo: 'La batería prestada que se desarmó',
    texto: 'La bombo de Bryan era de un conjunto de cumbia. Al tercer tema se salió el aro y lo terminamos sosteniendo con los pies mientras la banda seguía tocando.',
  },
  {
    titulo: 'Colectivo perdido, show igual',
    texto: 'Sebas se quedó sin colectivo y llegó caminando 40 minutos. Entró en escena con el sudor de la camiseta del club y se ganó el grito más grande de la noche.',
  },
];

/* --- Influencias: bandas que marcan el sonido, con país y detalle --- */
const INFLUENCIAS = [
  { banda: 'Ramones', origen: 'EE. UU.', nota: 'Coros simples y canciones de dos minutos.' },
  { banda: 'Los Violadores', origen: 'Argentina', nota: 'Punk en castellano con actitud de calle.' },
  { banda: 'The Clash', origen: 'Reino Unido', nota: 'Mezcla de rabia y melodía.' },
  { banda: 'Attaque 77', origen: 'Argentina', nota: 'Energía de punk rock porteño.' },
  { banda: 'Dead Kennedys', origen: 'EE. UU.', nota: 'Letras mordaces contra el sistema.' },
];

/* Iconos en SVG trazo (estilo stencil del sitio) para los botones internos */
const IconoResena = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path
      d="M5 4h11l3 3v13H5z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const IconoIntegrantes = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <circle cx="12" cy="8" r="3.4" fill="currentColor" />
    <path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5z" fill="currentColor" />
  </svg>
);

const IconoAnecdotas = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M5 4h11l3 3v13H5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M9 15c.5-4 2.5-8 5-11M8 16c2-1 6-1.5 8-1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const IconoInfluencias = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="12" cy="12" r="2.4" fill="currentColor" />
    <circle cx="12" cy="6.5" r="1.1" fill="currentColor" />
    <circle cx="16.8" cy="16" r="1.1" fill="currentColor" />
  </svg>
);

const ICONOS = {
  resena: IconoResena,
  integrantes: IconoIntegrantes,
  anecdotas: IconoAnecdotas,
  influencias: IconoInfluencias,
};

/* Enlace del EPK/Dosier en Google Drive (✏️ edita aquí si cambia). */
const EPK_URL =
  'https://drive.google.com/file/d/1Xp2wbu0oj2lbuBDBqFi-LXz6YZw5wAEb/view?usp=drive_link';

function Nosotros({ onClose }) {
  /* Bloque visible: arranca en la reseña. Los botones internos
     (pestañas) lo cambian sin recargar nada. */
  const [bloque, setBloque] = useState('resena');

  return (
    <section
      id="nosotros"
      className="nosotros-panel"
      aria-labelledby="nosotros-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título punk y botón para volver a la home */}
      <div className="nosotros-cabecera">
        <h2 id="nosotros-titulo" className="nosotros-titulo">
          Nosotros
        </h2>
                <button type="button" className="nosotros-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      
      
{/* Botones internos (pestañas): cambian el bloque visible */}
      <div className="nosotros-tabs" role="tablist" aria-label="Secciones de Nosotros">
        {BLOQUES.map(({ id, label }) => {
          const Icono = ICONOS[id];
          const activo = bloque === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activo}
              aria-controls={`nosotros-panel-${id}`}
              className={`nosotros-tab${activo ? ' nosotros-tab--activa' : ''}`}
              onClick={() => setBloque(id)}
            >
              <Icono />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* --- Bloque: Reseña --- */}
      {bloque === 'resena' && (
        <article
          id="nosotros-panel-resena"
          className="nosotros-bloque"
          role="tabpanel"
        >
          <h3 className="nosotros-bloque-titulo">LOS TEJAS PUNK</h3>
          {RESENA.map((parrafo, i) => (
            <p key={i} className="nosotros-texto">
              {parrafo}
            </p>
          ))}
        </article>
      )}

      {/* --- Bloque: Integrantes --- */}
      {bloque === 'integrantes' && (
        <article
          id="nosotros-panel-integrantes"
          className="nosotros-bloque"
          role="tabpanel"
        >
          <h3 className="nosotros-bloque-titulo">Los cinco de siempre</h3>
          <ul className="nosotros-integrantes">
            {INTEGRANTES.map(({ nombre, rol, detalle, foto }, i) => (
              <li key={nombre} className="nosotros-integrante">
                <span className="integrante-numero" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div className="integrante-marco">
                  <img className="integrante-foto" src={foto} alt={`Foto de ${nombre}`} loading="lazy" />
                </div>
                <div className="integrante-pie">
                  <span className="integrante-rol">{rol}</span>
                  <span className="integrante-nombre">{nombre}</span>
                  <span className="integrante-detalle">{detalle}</span>
                </div>
              </li>
            ))}
          </ul>
        </article>
      )}

      {/* --- Bloque: Anécdotas --- */}
      {bloque === 'anecdotas' && (
        <article
          id="nosotros-panel-anecdotas"
          className="nosotros-bloque"
          role="tabpanel"
        >
          <h3 className="nosotros-bloque-titulo">Teja Historias</h3>
          <ul className="nosotros-anecdotas">
            {ANECDOTAS.map(({ titulo, texto }) => (
              <li key={titulo} className="nosotros-anecdota">
                <span className="anecdota-titulo">{titulo}</span>
                <p className="nosotros-texto">{texto}</p>
              </li>
            ))}
          </ul>
        </article>
      )}

      {/* --- Bloque: Influencias --- */}
      {bloque === 'influencias' && (
        <article
          id="nosotros-panel-influencias"
          className="nosotros-bloque"
          role="tabpanel"
        >
          <h3 className="nosotros-bloque-titulo">De donde viene el ruido</h3>
          <ul className="nosotros-influencias">
            {INFLUENCIAS.map(({ banda, origen, nota }) => (
              <li key={banda} className="nosotros-influencia">
                <span className="influencia-banda">{banda}</span>
                <span className="influencia-origen">{origen}</span>
                <p className="nosotros-texto">{nota}</p>
              </li>
            ))}
          </ul>
        </article>
      )}

      <div className="nosotros-epk-contenedor">
        <a
          className="nosotros-epk"
          href="https://drive.google.com/file/d/1Xp2wbu0oj2lbuBDBqFi-LXz6YZw5wAEb/view?usp=drive_link"
          target="_blank"
          rel="noreferrer noopener"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M12 3v11m0 0l-4-4m4 4l4-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 19h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          Descargar EPK DOSIER
        </a>
      </div>
    </section>
  );
}

export default Nosotros;
