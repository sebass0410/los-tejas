import { useEffect, useState } from 'react';
import './CarruselLogos.css';

/* ============================================================
   Carrusel de logos — logo rotativo de la barra superior
   ------------------------------------------------------------
   Se alternan los 5 logos cada MS_POR_LOGO ms, con transición
   "punk" (golpe + glitch + descarga eléctrica).
   El tamaño base y los efectos se ajustan en CarruselLogos.css
   (`--logo-tamano`); el ajuste fino por logo, en ESCALA_POR_LOGO.
   ============================================================ */

/* Logos 1 a 5: viven en public/, así que se resuelven con PUBLIC_URL
   (mismo criterio que fondo.png), no con un import de webpack.
   Si algún día cambias las imágenes por otros nombres, edita esta lista. */
export const LOGOS_PUBLIC = [
  `${process.env.PUBLIC_URL}/logo1.png`,
  `${process.env.PUBLIC_URL}/logo2.png`,
  `${process.env.PUBLIC_URL}/logo3.png`,
  `${process.env.PUBLIC_URL}/logo4.png`,
  `${process.env.PUBLIC_URL}/logo5.png`,
];

/* ============================================================
   TAMAÑO BASE (referencia para los ajustes por logo)
   ------------------------------------------------------------
   Debe COINCIDIR con la variable CSS `--logo-tamano` de
   CarruselLogos.css. Es el lado de la caja donde se apilan los logos
   (la caja SIEMPRE mide esto: no cambia de tamaño al rotar). */
export const LOGO_TAMANO_BASE = 110;

/* ============================================================
   AJUSTE INDIVIDUAL POR LOGO (escala)
   ------------------------------------------------------------
   La caja del logo NO cambia de tamaño: siempre mide LOGO_TAMANO_BASE.
   Si quieres que UN logo concreto se vea más grande o más pequeño, añade
   aquí su factor de escala:

     'logo3.png': 1.35,   → se ve un 35% más grande
     'logo5.png': 0.8,    → un 20% más pequeño
   La clave es el NOMBRE del archivo (con su extensión) y el valor es un
   FACTOR (1 = tamaño normal). El escalado se aplica con `transform`, que
   NO afecta al layout: el logo se agranda por dentro sin empujar ni mover
   nada de lo que hay alrededor. Los logos que no aparezcan aquí se ven al
   tamaño normal. */
export const ESCALA_POR_LOGO = {
  // El logo4 se ve algo más grande que el resto.
  'logo4.png': 1.35,
};

/* Saca el nombre del archivo de una ruta ('.../logo3.png' → 'logo3.png').
   Sirve para buscar la escala por nombre en ESCALA_POR_LOGO sin depender
   de la ruta completa (que cambia entre dev y producción). */
const nombreArchivo = (src) => src.split('/').pop();

/* Logos del banner que se alternan cada pocos segundos.
   Cada logo del array es una entrada de PUBLIC_URL, así que la rotación es
   exactamente 1 → 2 → 3 → 4 → 5 → 1… sin ningún logo repetido.
   Para sumar más adelante otro logo: añade su ruta a LOGOS_PUBLIC y listo.
   `escala` es opcional: si el logo está en ESCALA_POR_LOGO, se usa su valor. */
export const LOGOS_BANNER = LOGOS_PUBLIC.map((src) => ({
  src,
  alt: 'Los Tejas Punk',
  escala: ESCALA_POR_LOGO[nombreArchivo(src)] ?? 1,
}));

/* Cada cuánto (ms) se pasa de un logo al siguiente.
   La entrada dura ~1s; con 5.5s cada logo se queda casi 4.5s quieto
   y perfectamente legible, y el relevo nunca pisa la anim anterior.

   IMPORTANTE: este valor está sincronizado con la variable CSS
   `--logo-duracion` de CarruselLogos.css, que fija cuánto dura la descarga
   eléctrica. Si cambias uno, cambia el otro con el MISMO valor. */
export const MS_POR_LOGO = 5500;

/* Logo rotativo: todos los logos se apilan y solo uno queda visible.
   El cambio lo dispara un temporizador y la transición "punk" la hace
   el CSS (clases .band-logo--layer / .is-active).

   El orden es siempre hacia adelante y en bucle:
   1 → 2 → 3 → 4 → 5 → 1 → 2 … Cuando llega al último, vuelve al primero. */
function CarruselLogos({ logos = LOGOS_BANNER, intervalo = MS_POR_LOGO }) {
  const [activo, setActivo] = useState(0);

  useEffect(() => {
    // Con un solo logo no hay nada que rotar.
    if (logos.length < 2) return undefined;

    const id = setInterval(() => {
      // Avanza siempre al siguiente y, tras el último, reinicia el ciclo.
      setActivo((i) => (i + 1) % logos.length);
    }, intervalo);

    return () => clearInterval(id);
  }, [logos.length, intervalo]);

  return (
    /* `data-activo` deja en el HTML qué logo está en pantalla (útil para
       depurar).

       ¿Por qué la key incluye `activo` y NO es solo el src? Porque quitar
       y volver a poner una clase NO reinicia una animación CSS: el
       navegador la ejecuta una sola vez en la vida del nodo. Al meter el
       índice activo en la key, React MONTA UN NODO NUEVO cada vez que el
       logo pasa a estar activo, y así su animación de entrada arranca de
       verdad en el 0% en cada cambio (no solo la primera vez). */
    /* La caja mide SIEMPRE LOGO_TAMANO_BASE: no cambia de tamaño entre
       logos, así nada de lo que hay debajo se mueve. El ajuste por logo se
       hace dentro, escalando sus imágenes (ver `--logo-escala` abajo). */
    <div className="band-logo-box" data-activo={activo}>
      {logos.map((logo, i) => {
        const esActivo = i === activo;
        return (
          /* Cada logo es una capa contenedora con DOS nodos que comparten
             la misma imagen: la placa nítida (.band-logo) y el clon RGB
             (.band-logo__rgb) que hace el desgarro del glitch. Al ser
             nodos distintos, sus animaciones no se pisan los `filter`. */
          <span
            key={`${logo.src}#${esActivo ? activo : 'inactivo'}`}
            className={'band-logo--layer' + (esActivo ? ' is-active' : '')}
            aria-hidden={esActivo ? undefined : true}
            /* Si este logo declara una escala propia, se inyecta como la
               variable --logo-escala en esta capa; el CSS la aplica con
               `transform: scale()` sobre las imágenes, de modo que el logo
               se agranda por dentro SIN cambiar el tamaño de la caja ni
               mover el resto de la página. */
            style={logo.escala !== 1 ? { '--logo-escala': logo.escala } : undefined}
          >
            {/* Envoltorio que aplica la escala del logo (--logo-escala).
                Agrupa la placa, el clon RGB y la chispa eléctrica para que
                escalen juntos. Como usa `transform`, el agrandado no cambia
                el tamaño de la caja ni mueve el resto de la página. */}
            <span className="band-logo__escala">
              {/* Descarga eléctrica que recorre el contorno del logo.
                  Cada arco es una COPIA de la propia imagen iluminada con
                  `drop-shadow`, para que el resplandor siga la silueta REAL
                  del PNG. Es decorativo: va oculto a lectores de pantalla. */}
              <span className="band-logo__chispa" aria-hidden="true">
                <img className="band-logo__chispa-arco" src={logo.src} alt="" />
                <img className="band-logo__chispa-arco" src={logo.src} alt="" />
                <img className="band-logo__chispa-arco" src={logo.src} alt="" />
              </span>
              <img className="band-logo" src={logo.src} alt={esActivo ? logo.alt : ''} />
              <img className="band-logo__rgb" src={logo.src} alt="" aria-hidden="true" />
            </span>
          </span>
        );
      })}
    </div>
  );
}

export default CarruselLogos;
