import { useState } from 'react';
import './Foro.css';

/* ============================================================
   Foro — sección que se abre al pulsar la tarjeta "Foro"
   de la barra de accesos (BarraDeTarjetas).
   ------------------------------------------------------------
   Foro local estilo tablón de anuncios:
   - Temas fijados arriba (anuncios de la banda).
   - Temas de la gente: al publicar se agregan al final del listado
     (guardado en el estado; en el futuro se puede conectar a un backend).
   - Cada tema muestra autor, fecha y cantidad de respuestas.
   - Los temas se pueden expandir para ver el mensaje completo.
   ============================================================ */

/* Temas iniciales del foro. nuevo: true = aparece arriba con sello "NUEVO".
   Para actualizar los anuncios basta editar este array. */
export const TEMAS_INICIALES = [
  {
    id: 't1',
    fijado: true,
    autor: 'Los Tejas Punk',
    fecha: '01 OCT 2026',
    titulo: 'Nueva gira: fechas confirmadas',
    cuerpo:
      'Ya están los fechas de la gira de fin de año. Todas las entradas se venden en puerta, no hay anticipadas. Mirá la sección Shows para más detalles.',
    respuestas: [
      {
        autor: 'gaston_riffs',
        fecha: '02 OCT 2026',
        texto: 'El del 15 en la plaza va a estar lleno, arranquen temprano.',
      },
    ],
  },
  {
    id: 't2',
    fijado: true,
    autor: 'Los Tejas Punk',
    fecha: '20 SEP 2026',
    titulo: 'Buscamos local para grabar',
    cuerpo:
      'Andamos buscando un galpón, sótano o garage en Los Tejas para grabar el próximo disco. Si conocés uno que no sea una caja de resonancia de heladeras, escribí al foro.',
    respuestas: [],
  },
  {
    id: 't3',
    autor: 'perro_sucio_fan',
    fecha: '28 SEP 2026',
    titulo: '¿Alguien tiene el bootleg del show del Cartón?',
    cuerpo:
      'Grabé unos 20 minutos con el celular pero se escucha el vendedor de choripanes más que la banda. Si alguien grabó algo mejor, háganlo circular.',
    respuestas: [
      {
        autor: 'merch_del_barrio',
        fecha: '29 SEP 2026',
        texto: 'Yo grabé casi todo el set, te lo paso por mail.',
      },
      {
        autor: 'chori_pan_lover',
        fecha: '29 SEP 2026',
        texto: 'Los choripanes también eran parte del show.',
      },
    ],
  },
  {
    id: 't4',
    autor: 'rana_del_sotano',
    fecha: '15 SEP 2026',
    titulo: 'Se busca baterista que no viva de promesas',
    cuerpo:
      'Banda de covers punk del barrio busca baterista. Ensayamos los domingos a la tarde. Se paga en asado y agradecimiento eterno.',
    respuestas: [
      {
        autor: 'bombo_tambor',
        fecha: '16 SEP 2026',
        texto: 'Interesado, tengo platillos y paciencia. Escribanme.',
      },
    ],
  },
];

/* Formato de fecha simple para los mensajes nuevos. */
function fechaHoy() {
  const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const hoy = new Date();
  return `${String(hoy.getDate()).padStart(2, '0')} ${meses[hoy.getMonth()]} ${hoy.getFullYear()}`;
}

function Foro({ onClose, onNuevaRespuesta }) {
  const [temas, setTemas] = useState(TEMAS_INICIALES);

  /* Tema expandido (id) para ver el mensaje completo y las respuestas. */
  const [expandido, setExpandido] = useState(null);

  /* Respuestas de la banda que llegan solas al publicar un tema:
     en este foro local (sin backend) simulamos la respuesta de otro
     usuario y avisamos a la campana de notificaciones de la barra. */
  const RESPUESTAS_BANDA = [
    '¡Gracias por escribir! Te contestamos por WhatsApp en un rato.',
    'Buen aviso, quedó anotado para la próxima fecha. 🤘',
    'Súmate a los ensayos del domingo, ahí coordinamos todo.',
  ];

  const programarRespuesta = (temaId, titulo) => {
    setTimeout(() => {
      const texto =
        RESPUESTAS_BANDA[Math.floor(Math.random() * RESPUESTAS_BANDA.length)];
      setTemas((prev) =>
        prev.map((t) =>
          t.id === temaId
            ? {
                ...t,
                respuestas: [
                  ...t.respuestas,
                  { autor: 'Los Tejas Punk', fecha: fechaHoy(), texto },
                ],
              }
            : t
        )
      );
      /* Aviso a la campana: llegó una respuesta de otro usuario. */
      if (onNuevaRespuesta) {
        onNuevaRespuesta(`Los Tejas Punk respondió a tu tema “${titulo}”.`);
      }
    }, 6000);
  };

  /* Formulario de nuevo tema. */
  const [mostrarForm, setMostrarForm] = useState(false);
  const [autor, setAutor] = useState('');
  const [titulo, setTitulo] = useState('');
  const [cuerpo, setCuerpo] = useState('');

  const publicarTema = (e) => {
    e.preventDefault();
    if (!autor.trim() || !titulo.trim() || !cuerpo.trim()) return;
    const nuevoTema = {
      id: `nuevo-${Date.now()}`,
      autor: autor.trim(),
      fecha: fechaHoy(),
      titulo: titulo.trim(),
      cuerpo: cuerpo.trim(),
      respuestas: [],
      nuevo: true,
    };
    setTemas((prev) => [nuevoTema, ...prev]);
    setAutor('');
    setTitulo('');
    setCuerpo('');
    setMostrarForm(false);
    programarRespuesta(nuevoTema.id, nuevoTema.titulo);
  };

  return (
    <section
      id="foro"
      className="foro-panel"
      aria-labelledby="foro-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título punk y botón para volver a la home */}
      <div className="foro-cabecera">
        <h2 id="foro-titulo" className="foro-titulo">
          Foro
        </h2>
        <button type="button" className="foro-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      <p className="foro-sub">
        El tablón del barrio: avisos, búsquedas y bootlegs circulan por acá.
      </p>

      {/* Botón para abrir el formulario de nuevo tema */}
      {!mostrarForm && (
        <button type="button" className="foro-crear" onClick={() => setMostrarForm(true)}>
          + Crear tema
        </button>
      )}

      {/* Formulario de nuevo tema */}
      {mostrarForm && (
        <form className="foro-form" onSubmit={publicarTema}>
          <input
            type="text"
            className="foro-input"
            placeholder="Tu nombre o apodo"
            value={autor}
            onChange={(e) => setAutor(e.target.value)}
            maxLength={30}
            required
          />
          <input
            type="text"
            className="foro-input"
            placeholder="Título del tema"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={80}
            required
          />
          <textarea
            className="foro-textarea"
            placeholder="Contá lo que quieras publicar..."
            value={cuerpo}
            onChange={(e) => setCuerpo(e.target.value)}
            rows={4}
            maxLength={600}
            required
          />
          <div className="foro-form-botones">
            <button type="submit" className="foro-publicar">
              Publicar
            </button>
            <button
              type="button"
              className="foro-cancelar"
              onClick={() => {
                setMostrarForm(false);
                setAutor('');
                setTitulo('');
                setCuerpo('');
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Listado de temas: fijados primero, luego el resto por más nuevo */}
      <ul className="foro-lista">
        {temas.map((tema) => (
          <li key={tema.id} className={tema.fijado ? 'foro-tema foro-tema--fijado' : 'foro-tema'}>
            <button
              type="button"
              className="foro-tema-cabecera"
              onClick={() => setExpandido(expandido === tema.id ? null : tema.id)}
              aria-expanded={expandido === tema.id}
            >
              <span className="foro-tema-titulo">
                {tema.fijado && <span className="foro-tema-fijado">📌</span>}
                {tema.nuevo && <span className="foro-tema-nuevo">NUEVO</span>}
                {tema.titulo}
              </span>
              <span className="foro-tema-meta">
                {tema.autor} · {tema.fecha} · {tema.respuestas.length}{' '}
                {tema.respuestas.length === 1 ? 'respuesta' : 'respuestas'}
              </span>
            </button>

            {/* Contenido expandido */}
            {expandido === tema.id && (
              <div className="foro-tema-cuerpo">
                <p className="foro-tema-texto">{tema.cuerpo}</p>

                {tema.respuestas.length > 0 && (
                  <ul className="foro-respuestas">
                    {tema.respuestas.map((r, i) => (
                      <li key={`${tema.id}-r${i}`} className="foro-respuesta">
                        <span className="foro-respuesta-autor">{r.autor}</span>
                        <span className="foro-respuesta-fecha">{r.fecha}</span>
                        <p className="foro-respuesta-texto">{r.texto}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Foro;
