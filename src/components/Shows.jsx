import { useState, useRef, useEffect } from 'react';
import './Shows.css';

/* ============================================================
   Shows — sección que se abre al pulsar la tarjeta "Shows"
   de la barra de accesos (BarraDeTarjetas).
   ------------------------------------------------------------
   Línea de tiempo vertical interactiva: cada show es un punto
   sobre la línea. Al pulsarlo se expande el detalle (lugar,
   ciudad, hora y entrada). Los shows pasados quedan tachados,
   el próximo aparece destacado con neón.
   Los shows se agrupan automáticamente por año: el año se
   muestra como encabezado con su propio hito sobre la línea.
   Hereda las variables de marca de :root en App.css:
   --negro, --negro-suave, --verde, --verde-oscuro, --amarillo,
   --rojo, --rojo-oscuro, --fuente-titulo.
   ============================================================ */

/* Listado de shows. pasado: true = ya tocó; destacado: el próximo.
   Para actualizar la agenda basta editar este array.
   fotos: hasta 3 rutas o enlaces de fotos del show (desde /public o URL
   completa, ej. 'https://...'). Dejá el array vacío [] y el botón
   "Ver fotos" no aparece en esa cajita. */
export const SHOWS = [
  {
    id: 's0',
    fecha: 'Formación',
    anio: '2020',
    titulo: 'Nace la banda',
    lugar: 'El galpón de siempre',
    ciudad: 'Los Tejas',
    hora: '--:--',
    entrada: 'Sin público',
    pasado: true,
    /* Hasta 3 fotos: ruta desde /public o URL completa */
    fotos: ['/SHOWS/2020/primer logo.jpeg', '/SHOWS/2020/3.jpg'],
    descripcion:
      'El primer ensayo: equipo prestado, cables enredados y la idea fija de hacer ruido propio.',
  },
  {
    id: 's1-2021',
    fecha: '—',
    anio: '2021',
    titulo: 'Primeros shows del año',
    lugar: 'Escenarios de la zona',
    ciudad: 'Los Tejas',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    /* Hasta 3 fotos: ruta desde /public o URL completa */
    fotos: [
      '/SHOWS/2021/afiche_Mesa de trabajo 1.jpg',
      '/SHOWS/2021/fotos_Mesa de trabajo 1.jpg',
      '/SHOWS/2021/fotos_Mesa de trabajo 1 copia.jpg',
      '/SHOWS/2021/fotos_Mesa de trabajo 1 copia 2.jpg',
      '/SHOWS/2021/fotos_Mesa de trabajo 1 copia 3.jpg',
    ],
    descripcion:
      'El primer año tocando en vivo: afiches dibujados a mano y las primeras fotos de la banda en escena.',
  },
  {
    id: 's2-2022a',
    fecha: 'ENE',
    anio: '2022',
    titulo: 'Polirock 2022',
    lugar: 'Festival Polirock',
    ciudad: 'Nariño',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    fotos: ['/SHOWS/2022/enero 2 polirock 2022/afiche_Mesa de trabajo 1 copia 2.jpg'],
    descripcion:
      'Primer festival del año: el afiche que anunció nuestra presentación en el Polirock.',
  },
  {
    id: 's2-2022b',
    fecha: '17-18 DIC',
    anio: '2022',
    titulo: 'Nariño Vive Underground',
    lugar: 'Festival Nariño Vive Underground',
    ciudad: 'Nariño',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    fotos: [
      '/SHOWS/2022/Nariño Vive Underground 17 - 18 de diciembre/afiche_Mesa de trabajo 1 copia.jpg',
      '/SHOWS/2022/Nariño Vive Underground 17 - 18 de diciembre/fotos_Mesa de trabajo 1.jpg',
      '/SHOWS/2022/Nariño Vive Underground 17 - 18 de diciembre/fotos_Mesa de trabajo 1 copia.jpg',
    ],
    descripcion:
      'Dos noches de underground nariñense para cerrar el año, con afiche propio y fotos del vivo.',
  },
  {
    id: 's3-2023',
    fecha: '—',
    anio: '2023',
    titulo: 'Shows del 2023',
    lugar: 'Varios escenarios',
    ciudad: 'Nariño',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    fotos: [
      '/SHOWS/2023/afiche_Mesa de trabajo 1 copia 3.jpg',
      '/SHOWS/2023/afiche_Mesa de trabajo 1 copia 4.jpg',
    ],
    descripcion:
      'Los afiches del 2023: la banda ya giraba con nombre propio por la escena.',
  },
  {
    id: 's4-2024',
    fecha: '—',
    anio: '2024',
    titulo: 'Mountain Fest 2024',
    lugar: 'Festival Mountain Fest',
    ciudad: 'Nariño',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    fotos: ['/SHOWS/2024/mountain fest 2024.jpeg'],
    descripcion:
      'El afiche del Mountain Fest 2024: ruido entre montañas y una fecha para el recuerdo.',
  },
  {
    id: 's5-2025a',
    fecha: '—',
    anio: '2025',
    titulo: 'Plaza Rock',
    lugar: 'Plaza principal',
    ciudad: 'Nariño',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    fotos: ['/SHOWS/2025/plaza rock.jpeg'],
    descripcion:
      'Rock a cielo abierto: el afiche que convocó al público de la plaza.',
  },
  {
    id: 's5-2025b',
    fecha: 'NOV 22-23',
    anio: '2025',
    titulo: 'Background — fin de semana doble',
    lugar: 'Escenario Background',
    ciudad: 'Nariño',
    hora: '--:--',
    entrada: '—',
    pasado: true,
    fotos: [
      '/SHOWS/2025/background.jpg',
      '/SHOWS/2025/background noviembre .jpeg',
      '/SHOWS/2025/background noviembre 22 - 23 .jpeg',
    ],
    descripcion:
      'Doble fecha de noviembre en Background: dos afiches, dos noches de ruido.',
  },
  {
    id: 's1',
    fecha: '14 SEP',
    anio: '2026',
    titulo: 'Polirock 2026',
    lugar: 'Festival Polirock',
    ciudad: 'Nariño',
    hora: '21:00',
    entrada: 'Entrada libre',
    pasado: true,
    /* Hasta 3 fotos: ruta desde /public o URL completa */
    fotos: [
      '/SHOWS/2026/polirock.jpeg',
      '/SHOWS/2026/polirock2.jpeg',
      '/SHOWS/2026/polirock3.jpeg',
      '/SHOWS/2026/polirock4.jpeg',
      '/SHOWS/2026/polirock5.jpeg',
      '/SHOWS/2026/polirock6.jpeg',
    ],
    descripcion:
      'Primer festival del año: mosh desde la primera canción y el Polirock al borde del colapso.',
  },
];

/* Agrupa los shows por año (por si se reutiliza en futuras versiones). */
export function agruparPorAnio(shows) {
  return shows.reduce((grupos, show) => {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.anio === show.anio) {
      ultimo.shows.push(show);
    } else {
      grupos.push({ anio: show.anio, shows: [show] });
    }
    return grupos;
  }, []);
}

function Shows({ onClose }) {
  /* Todos los años de la línea de tiempo: desde la formación (2020) hasta 2026.
     Se combinan con los años que aparezcan en SHOWS por si se agregan otros. */
  const RANGO = ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];
  const anios = [...new Set([...RANGO, ...SHOWS.map((s) => s.anio)])];

  /* Año seleccionado. Por defecto: el año del próximo show (destacado)
     o el primer año si ninguno está destacado. */
  const inicial = SHOWS.find((s) => s.destacado)?.anio || anios[0];
  const [anioSel, setAnioSel] = useState(inicial);

  /* Galería de fotos: id del show cuya galería está abierta (null = cerrada). */
  const [galeriaAbierta, setGaleriaAbierta] = useState(null);

  /* Deslizamiento automático: el ticket del año activo se mueve por la
     cinta hasta quedar centrado en el visor (al montar y al cambiar). */
  const timelineRef = useRef(null);
  const ticketsRef = useRef({});

  useEffect(() => {
    const contenedor = timelineRef.current;
    const ticket = ticketsRef.current[anioSel];
    if (!contenedor || !ticket) return;
    /* Centrar el ticket activo en el visor de la cinta, con desplazamiento suave. */
    const destino =
      ticket.offsetLeft - contenedor.clientWidth / 2 + ticket.offsetWidth / 2;
    contenedor.scrollTo({
      left: Math.max(0, destino),
      behavior: 'smooth',
    });
  }, [anioSel]);

  /* Shows del año activo */
  const delAnio = SHOWS.filter((s) => s.anio === anioSel);

  const cambiarAnio = (anio) => {
    setAnioSel(anio);
  };

  const grupos = agruparPorAnio(SHOWS);

  return (
    <section
      id="shows"
      className="shows-panel"
      aria-labelledby="shows-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título punk y botón para volver a la home */}
      <div className="shows-cabecera">
        <h2 id="shows-titulo" className="shows-titulo">
          Shows
        </h2>
        <button type="button" className="shows-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      <p className="shows-sub">
        Elegí un año y toca cada ticket de la línea (arranca en 2020) para ver la foto y el detalle del show.
      </p>

      {/* ===== Línea de tiempo: cinta de casete con tickets de año =====
          Cada año es un “ticket” pinchado en la cinta magnética que corre
          por debajo; el ticket activo levanta su aguja. */}
      <div
        ref={timelineRef}
        className="shows-timeline"
        role="tablist"
        aria-label="Años"
      >
        {/* Cinta magnética de casete (fondo animado) */}
        <div className="shows-cinta" aria-hidden="true" />
        {/* Agujas de lectura izquierda y derecha */}
        <span className="shows-aguja shows-aguja--izq" aria-hidden="true">◀</span>
        <span className="shows-aguja shows-aguja--der" aria-hidden="true">▶</span>

        {/* Ticket origen: 2020, formación de la banda */}
        <button
          type="button"
          role="tab"
          aria-selected={anioSel === '2020'}
          className={[
            'shows-ticket',
            'shows-ticket--origen',
            anioSel === '2020' ? 'shows-ticket--activo' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          ref={(el) => { ticketsRef.current['2020'] = el; }}
          data-volteada="false"
          onClick={() => cambiarAnio('2020')}
        >
          <span className="shows-ticket-anio">2020</span>
          <span className="shows-ticket-etiqueta">Formación</span>
        </button>

        {/* Tickets de los demás años */}
        {anios
          .filter((a) => a !== '2020')
          .map((anio, i) => {
            const activo = anio === anioSel;
            const delAnioLista = SHOWS.filter((s) => s.anio === anio);
            const hayDestacado = delAnioLista.some((s) => s.destacado);
            /* Alternancia de púas: una con la punta abajo, la siguiente
               volteada con la punta arriba (los índices impares se dan
               vuelta con la clase --volteada). El índice arranca en 1
               porque la púa origen (2020) es la primera de la fila. */
            const volteada = (i + 1) % 2 === 1;
            return (
              <button
                key={anio}
                type="button"
                role="tab"
                aria-selected={activo}
                className={[
                  'shows-ticket',
                  activo ? 'shows-ticket--activo' : '',
                  hayDestacado ? 'shows-ticket--destacado' : '',
                  volteada ? 'shows-ticket--volteada' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                ref={(el) => { ticketsRef.current[anio] = el; }}
                onClick={() => cambiarAnio(anio)}
              >
                <span className="shows-ticket-anio">{anio}</span>
              </button>
            );
          })}
      </div>

      {/* ===== Shows del año elegido: cajitas expandibles, sin segunda línea ===== */}
      <div className="shows-lista" role="tabpanel" aria-label={`Shows de ${anioSel}`}>
        {delAnio.length === 0 ? (
          <p className="shows-vacio">Todavía no hay shows cargados de {anioSel}.</p>
        ) : (
          delAnio.map(({ id, fecha, titulo, lugar, ciudad, hora, entrada, pasado, destacado, descripcion, fotos = [] }) => {
            return (
              <div
                key={`${fecha}-${titulo}`}
                className={[
                  'shows-detalle',
                  pasado ? 'shows-detalle--pasado' : '',
                  destacado ? 'shows-detalle--destacado' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <h3 className="shows-evento-titulo">
                  <span className="shows-fecha-tag">{fecha} · {anioSel}</span>{' '}
                  {titulo}
                </h3>
                {descripcion && <p className="shows-evento-desc">{descripcion}</p>}
                <p className="shows-evento-linea">
                  <strong>{lugar}</strong> — {ciudad}
                </p>
                <p className="shows-evento-linea">
                  {hora} hs · {entrada}
                </p>
                {destacado && (
                  <p className="shows-evento-aviso">¡Próximo show! No te lo pierdas.</p>
                )}
                {/* Botón "Ver fotos": solo aparece si el show tiene fotos cargadas.
                   Al pulsarlo se abre/cierra la mini-galería (hasta 3 fotos). */}
                {fotos.length > 0 && (
                  <>
                    <button
                      type="button"
                      className="shows-fotos-boton"
                      aria-expanded={galeriaAbierta === id}
                      onClick={() => setGaleriaAbierta(galeriaAbierta === id ? null : id)}
                    >
                      📸 Ver fotos ({fotos.length}) {galeriaAbierta === id ? '▲' : '▼'}
                    </button>
                    {galeriaAbierta === id && (
                      <div className="shows-fotos-galeria">
                        {fotos.map((foto, i) => (
                          <a
                            key={`${id}-foto-${i}`}
                            href={foto}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shows-fotos-item"
                          >
                            <img src={foto} alt={`${titulo} — foto ${i + 1}`} loading="lazy" />
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export default Shows;
