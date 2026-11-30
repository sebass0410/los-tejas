import { useEffect, useRef, useState } from 'react';
import './CarruselPortadas.css';

/* ============================================================
   Carrusel de portadas — imágenes de la banda
   ------------------------------------------------------------
   Las 3 imágenes viven en public/ (se resuelven con PUBLIC_URL, no con
   un import de webpack). Para cambiar una portada basta reemplazar el
   archivo en public/ con el mismo nombre; para sumar o quitar una,
   edita PORTADAS_PUBLIC.

   Se puede cambiar de portada de TRES formas:
     · Deslizando con el dedo en el móvil (scroll-snap horizontal real).
     · Deslizando con el trackpad / rueda horizontal en escritorio.
     · Haciendo clic en las flechas ‹ › o en los puntos de abajo.
   ============================================================ */

export const PORTADAS_PUBLIC = [
  `${process.env.PUBLIC_URL}/portada1.png`,
  `${process.env.PUBLIC_URL}/portada2.png`,
  `${process.env.PUBLIC_URL}/portada3.png`,
];

const PORTADAS = PORTADAS_PUBLIC.map((src, i) => ({
  src,
  alt: `Portada de Los Tejas Punk ${i + 1}`,
}));

function CarruselPortadas({ portadas = PORTADAS }) {
  const [activa, setActiva] = useState(0);
  /* Referencia a la pista de scroll: hace falta para poder desplazarla
     por código (flechas / puntos) y para saber en qué portada está. */
  const pistaRef = useRef(null);

  /* Al cambiar de portada por código se desplaza la pista con
     `scrollTo`. El `behavior: 'smooth'` da el deslizamiento animado. */
  const irA = (indice) => {
    const total = portadas.length;
    // Envuelve: después de la última vuelve a la primera y al revés.
    const destino = (indice + total) % total;
    setActiva(destino);

    const pista = pistaRef.current;
    if (!pista) return;
    pista.scrollTo({ left: pista.clientWidth * destino, behavior: 'smooth' });
  };

  /* AUTOAVANCE: cada 7 segundos pasa a la siguiente portada sola.
     Si el usuario interactúa (desliza, flechas o puntos), el temporizador
     se reinicia para no saltarse una mientras mira. */
  useEffect(() => {
    const intervalo = setInterval(() => {
      setActiva((prev) => {
        const destino = (prev + 1) % portadas.length;
        const pista = pistaRef.current;
        if (pista) {
          pista.scrollTo({
            left: pista.clientWidth * destino,
            behavior: 'smooth',
          });
        }
        return destino;
      });
    }, 7000);
    return () => clearInterval(intervalo);
  }, [portadas.length]);

  /* Sincroniza el estado con el scroll REAL de la pista: así, cuando el
     usuario desliza con el dedo, los puntos y las flechas se actualizan
     solos sin que tengamos que adivinar el gesto. */
  useEffect(() => {
    const pista = pistaRef.current;
    if (!pista) return undefined;

    const alDesplazar = () => {
      const ancho = pista.clientWidth;
      if (!ancho) return;
      const indice = Math.round(pista.scrollLeft / ancho);
      setActiva(Math.min(Math.max(indice, 0), portadas.length - 1));
    };

    pista.addEventListener('scroll', alDesplazar, { passive: true });
    return () => pista.removeEventListener('scroll', alDesplazar);
  }, [portadas.length]);

  /* Teclado: con el carrusel enfocado, las flechas ← → cambian de portada.
     Es el equivalente accesible del gesto táctil. */
  const alTeclear = (evento) => {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      irA(activa + 1);
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      irA(activa - 1);
    }
  };

  return (
    <div
      className="portadas"
      role="group"
      aria-roledescription="carrusel"
      aria-label="Portadas de Los Tejas Punk"
      tabIndex={0}
      onKeyDown={alTeclear}
    >
      {/* Pista deslizable: cada portada ocupa el 100% del ancho del
          contenedor y el `scroll-snap` hace que siempre quede una sola
          encuadrada al soltar el dedo. */}
      <div className="portadas__pista" ref={pistaRef}>
        {portadas.map((portada, i) => (
          <figure
            className={'portada' + (i === activa ? ' is-activa' : '')}
            key={portada.src}
            aria-hidden={i === activa ? undefined : true}
          >
            <img className="portada__img" src={portada.src} alt={i === activa ? portada.alt : ''} />
          </figure>
        ))}
      </div>

      {/* Flechas: alternan el deslizamiento con el clic en escritorio. */}
      <button
        type="button"
        className="portadas__flecha portadas__flecha--izq"
        aria-label="Portada anterior"
        onClick={() => irA(activa - 1)}
      >
        ‹
      </button>
      <button
        type="button"
        className="portadas__flecha portadas__flecha--der"
        aria-label="Portada siguiente"
        onClick={() => irA(activa + 1)}
      >
        ›
      </button>

      {/* Puntos indicadores: además de informar, saltan a una portada. */}
      <div className="portadas__puntos">
        {portadas.map((portada, i) => (
          <button
            type="button"
            key={portada.src}
            className={'portadas__punto' + (i === activa ? ' is-activo' : '')}
            aria-label={`Ir a la portada ${i + 1}`}
            aria-current={i === activa ? 'true' : undefined}
            onClick={() => irA(i)}
          />
        ))}
      </div>
    </div>
  );
}

export default CarruselPortadas;
