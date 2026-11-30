import { useEffect, useRef, useState } from 'react';
import './Videos.css';

/* ============================================================
   Videos — carrusel INFINITO de 3 clips de la banda
   ------------------------------------------------------------
   La tira repite los 3 videos varias veces (copias) y se
   re-ancla al centro cada vez que se sale hacia los extremos:
   el resultado es que NUNCA se acaba, siempre se puede seguir
   deslizando en la misma dirección. Se navega con el dedo,
   con las flechas ‹ › o tocando los puntos de abajo.

   Sin ventanas emergentes: los videos se muestran directos.
   Solo el video ACTIVO monta su reproductor (así al deslizar
   el resto quedan en pausa y no quedan varios sonando).
   ============================================================ */

/* ============================================================
   ✏️ ZONA PARA CAMBIAR LOS VIDEOS — EDITA SOLO AQUÍ
   ------------------------------------------------------------
   Para cambiar un video del carrusel:

   1. Copia el enlace de YouTube, por ejemplo:
         https://www.youtube.com/watch?v=7QMHK57Qj5Y

   2. Pon en 'id' el código que va después de "v=" (los 11
      caracteres: 7QMHK57Qj5Y). Si el enlace tiene algo más
      después, como "&t=1318s", IGNÓRALO: solo cuenta el código.

   3. Pon en 'titulo' el nombre con el que quieres que aparezca.

   El orden de la lista es el orden del carrusel (el primero
   es el que se ve al entrar).
   ============================================================ */
const VIDEOS = [
  { id: '7QMHK57Qj5Y', titulo: 'Una Borrachera con Chapil' },
  { id: 'BX2WR8IT8l0', titulo: 'Repaso Los Tejas 2021-12-26' },
  { id: '18vrSNp9Uk4', titulo: 'Desmembrado' },
];

/* Copias de la lista para el bucle infinito. Con 3 copias hay
   siempre una "colchoneta" a cada lado del video activo: al
   deslizar nunca se ve el borde de la tira. */
const COPIAS = 3;
const N = VIDEOS.length; // videos reales (3)
const TOTAL = COPIAS * N; // láminas totales (9)

/* Índice del CENTRO de la tira (primera lámina de la copia del medio). */
const CENTRO = N; // = 3

/* Una lámina del carrusel: reproductor (si es la activa) o panel en
   pausa + título del clip. */
function LaminaVideo({ id, titulo, activa }) {
  const fuente = `https://www.youtube.com/embed/${id}?rel=0&playsinline=1`;

  return (
    <div className="videos__lamina">
      <div className="videos__marco">
        {/* Reproductor de YouTube: controles nativos y pantalla completa.
            Solo la lámina ACTIVA monta su iframe; las demás muestran un
            panel en pausa con el título, sin ventanas de aviso. */}
        {activa ? (
          <iframe
            className="videos__player"
            src={fuente}
            title={titulo}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          >
          </iframe>
        ) : (
          <div className="videos__pausa">
            <span className="videos__pausa-icono" aria-hidden="true">▶</span>
            <p className="videos__pausa-nombre">{titulo}</p>
          </div>
        )}
      </div>

      {/* Título del clip en neón, para saber cuál se está viendo. */}
      <h3 className="videos__nombre">{titulo}</h3>
    </div>
  );
}

function Videos() {
  /* Índice REAL del video visible (0..2), lo que marcan flechas y puntos. */
  const [indice, setIndice] = useState(0);
  /* Índice ABSOLUTO dentro de la tira (0..8): apunta a la copia del medio. */
  const [absoluto, setAbsoluto] = useState(CENTRO);
  const tira = useRef(null);

  /* Al montar, coloca la tira en la copia del medio sin animación. */
  useEffect(() => {
    if (tira.current) {
      tira.current.scrollLeft = CENTRO * tira.current.clientWidth;
    }
  }, []);

  /* Re-anclaje: cuando el scroll entra en la primera o en la última copia,
     salta INSTANTÁNEAMENTE a la lámina equivalente de la copia del medio.
     El salto es invisible (misma imagen) y la tira vuelve a tener todo
     el camino libre a ambos lados: bucle infinito. */
  const reanclar = (pos) => {
    if (!tira.current) return pos;
    if (pos < N || pos >= 2 * N) {
      const equivalente = CENTRO + (pos % N);
      tira.current.scrollLeft = equivalente * tira.current.clientWidth;
      return equivalente;
    }
    return pos;
  };

  /* El scroll-snap del CSS deja la lámina alineada; aquí solo escuchamos
     ese scroll para saber qué video está activo y re-anclar la tira. */
  const alDeslizar = () => {
    if (!tira.current) return;
    const ancho = tira.current.clientWidth;
    if (ancho === 0) return;
    const crudo = Math.round(tira.current.scrollLeft / ancho);
    const pos = reanclar(crudo);
    setAbsoluto(pos);
    setIndice(((pos % N) + N) % N);
  };

  /* Navegación: mueve una lámina y da la vuelta al llegar al extremo. */
  const mover = (delta) => {
    const nuevoAbs = reanclar(absoluto) + delta;
    // Vuelta infinita: si pasa del total, vuelve al principio (y viceversa).
    const objetivo = (nuevoAbs + TOTAL) % TOTAL;
    setAbsoluto(objetivo);
    setIndice(((objetivo % N) + N) % N);
    if (tira.current) {
      tira.current.scrollTo({
        left: objetivo * tira.current.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  /* Ir directo a un video desde los puntos. */
  const irA = (videoIndice) => {
    const objetivo = CENTRO + videoIndice;
    setAbsoluto(objetivo);
    setIndice(videoIndice);
    if (tira.current) {
      tira.current.scrollTo({
        left: objetivo * tira.current.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section className="videos" aria-label="Videos de Los Tejas Punk">
      {/* Carrusel infinito: tira deslizable + flechas + puntos. */}
      <div className="videos__carrusel">
        <button
          type="button"
          className="videos__flecha videos__flecha--izq"
          aria-label="Video anterior"
          onClick={() => mover(-1)}
        >
          ‹
        </button>

        <div
          className="videos__tira"
          ref={tira}
          onScroll={alDeslizar}
          tabIndex={0}
        >
          {/* COPIAS veces los mismos 3 videos, uno detrás de otro. */}
          {Array.from({ length: COPIAS }, (_, copia) =>
            VIDEOS.map((video, pos) => (
              <LaminaVideo
                key={`${video.id}-${copia}`}
                id={video.id}
                titulo={video.titulo}
                activa={copia * N + pos === absoluto}
              />
            ))
          )}
        </div>

        <button
          type="button"
          className="videos__flecha videos__flecha--der"
          aria-label="Video siguiente"
          onClick={() => mover(1)}
        >
          ›
        </button>
      </div>

      {/* Puntos indicadores: tocando un punto se salta a ese video. */}
      <div className="videos__puntos" role="tablist" aria-label="Elegir video">
        {VIDEOS.map((video, pos) => (
          <button
            key={video.id}
            type="button"
            role="tab"
            aria-label={`Ir al video ${pos + 1}: ${video.titulo}`}
            aria-selected={pos === indice}
            className={`videos__punto ${pos === indice ? 'videos__punto--activo' : ''}`}
            onClick={() => irA(pos)}
          />
        ))}
      </div>

      {/* Frase de cierre bajo el carrusel: cuatro versos del lema punk,
          con notas musicales flotando a los lados.
          El texto se escribe, parpadea como neón, desaparece, espera 2s y
          vuelve a aparecer: el ciclo completo vive en Videos.css.
          Los símbolos son ♪ (corchea) y ♫ (par de corcheas). */}
      <div className="videos__con-notas">
        {/* Notas de la izquierda (3, en distintas posiciones y ritmos). */}
        <div className="videos__notas videos__notas--izq" aria-hidden="true">
          <span className="videos__nota nota-1">♪</span>
          <span className="videos__nota nota-2">♫</span>
          <span className="videos__nota nota-3">♪</span>
        </div>

        <p className="videos__frase">
          <span className="videos__verso">Estamos viejos</span>
          <span className="videos__verso">Bien acabados</span>
          <span className="videos__verso">Tomen cerveza</span>
          <span className="videos__verso">Que siga el caos</span>
        </p>

        {/* Notas de la derecha (3, con ritmos desfasados de las de la izq.). */}
        <div className="videos__notas videos__notas--der" aria-hidden="true">
          <span className="videos__nota nota-1">♫</span>
          <span className="videos__nota nota-2">♪</span>
          <span className="videos__nota nota-3">♫</span>
        </div>
      </div>
    </section>
  );
}

export default Videos;
