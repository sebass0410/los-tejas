import { useEffect, useRef, useState } from 'react';
import './Musica.css';

/* ============================================================
   Música — sección que se abre al pulsar la tarjeta "Música".
   ------------------------------------------------------------

   El AUDIO sale de YouTube con un MINI-REPRODUCTOR VISIBLE
   (esquina inferior derecha, 200px+ como exige YouTube).
   La interfaz propia (tracklist, perilla, progreso, letras)
   controla ese player mediante enablejsapi + postMessage.

   El MiniPlayer vive en App.js (fuera del panel): por eso la
   música sigue sonando aunque cierres la sección Música.

   CABECERAS ALTERNADAS:
   - Sin canción sonando → portada del álbum (ficha técnica).
   - Con canción sonando → vista "Sonando ahora" (letra).
   Ambas comparten la misma cuadrícula y proporciones.
   ============================================================ */

/* ============================================================
   ✏️ ZONA PARA CAMBIAR LAS CANCIONES — EDITA SOLO AQUÍ
   ------------------------------------------------------------   Para cambiar una:
   1. Copia el enlace del video, por ejemplo:
        https://www.youtube.com/watch?v=yFPJjRwMRqg
   2. Pon en 'youtubeId' el código de 11 caracteres que va
      después de "v=" (en el ejemplo: yFPJjRwMRqg).
   3. Pon en 'titulo' el nombre con el que quieres que aparezca.
   'imagen' es la portada de "Sonando ahora" (opcional).
   ============================================================ */
export const CANCIONES = [
  {
    numero: '01',
    titulo: 'Desmembrado',
    youtubeId: 'yFPJjRwMRqg',
    imagen: '/caratula.jpg',
    letra: `No se rinda, camarada,
no me entiende lo que pasa,
no se dejen amedrentar.

Nos disparan, nos reprimen,
nos torturan, nos maltratan
y nos tiran a matar.

Escuadrón de criminales,
asesinos de uniforme
que te matan sin pensarlo

Escuadrón de criminales,
asesinos de uniforme
que te matan sin pensarlo

Desmembrado por los tombos
desmembrado, desmembrado
Desmembrado por los tombos
desmembrado, desmembrado
Desmembrado por los tombos
desmembrado, desmembrado
Yah.

No se rinda, camarada,
no me entiende lo que pasa,
no se dejen amedrentar.

Nos disparan, nos reprimen,
nos torturan, nos maltratan
y nos tiran a matar.

Escuadrón de criminales,
asesinos de uniforme
que te matan sin pensarlo

Escuadrón de criminales,
asesinos de uniforme
que te matan sin pensarlo

Desmembrado por los tombos
desmembrado, desmembrado
Desmembrado por los tombos
desmembrado, desmembrado
Desmembrado por los tombos
desmembrado, desmembrado
Yah.`,
  },
  {
    numero: '02',
    titulo: 'Perro Sucio',
    youtubeId: 'u5BkOtaS0Fs',
    imagen: '/caratula.jpg',
    letra: `Ese perro de mi cuadra
es un perro infeliz
sale todos los días
donde la vecina a hacer pis

Siempre busca en los tarros
hueso, un poco de comida
duerme en las calles
debajo de una alcantarilla

En la esquina de la plaza
roba tripas, picha piernas
muerde viejos, corre perras
pero se queda con las negras

En el parque muerde locos
en la calle sigue en coches
pero siempre corre
marihuanos en las noches

Con sus patas rasca pulgas
con su hocico huele culos
con su lengua lame gente
directivos y gerentes

Siempre mea en todas partes
siempre ladra todo el día
siempre caga en las tardes
frente a la alcaldía

Con sus patas rasca pulgas
con su hocico huele culos
con su lengua lame gente
directivos y gerentes

Siempre mea en todas partes
siempre ladra todo el día
siempre caga en las tardes
frente a la alcaldía

Ese perro de mi cuadra
es un perro infeliz
sale todos los días
donde la vecina a hacer pis

Siempre busca en los tarros
hueso, un poco de comida
duerme en las calles
debajo de una alcantarilla

En la esquina de la plaza
roba tripas, picha piernas
muerde viejos, corre perras
pero se queda con las negras

En el parque muerde locos
en la calle sigue en coches
pero siempre corre
marihuanos en las noches

Con sus patas rasca pulgas
con su hocico huele culos
con su lengua lame gente
directivos y gerentes

Siempre mea en todas partes
siempre ladra todo el día
siempre caga en las tardes
frente a la alcaldía

Con sus patas rasca pulgas
con su hocico huele culos
con su lengua lame gente
directivos y gerentes

Siempre mea en todas partes
siempre ladra todo el día
siempre caga en las tardes
frente a la alcaldía`,
  },
  {
    numero: '03',
    titulo: 'Tierra Infectada',
    youtubeId: 'j-BLPZPl9fM',
    imagen: '/caratula.jpg',
    letra: `Tierra infectada de avaricia,
que se consume sin piedad
Un cerdo a cargo incompetente,
que asesina sin mediar

Estado muerto desangrado,
muertos los niños, muertos tus hermanos
Asesinan y violan mujeres,
pueblo roto sumido en guerra

Oh oh oh
Tierra infectada
Oh oh oh
Tierra infectada
Oh oh oh
Tierra infectada
Oh oh oh

Quiero destruir una tanqueta
a los del ESMAD darles en la geta
Quiero prender al presidente
y que se hunda con toda su gente

Quiero destruir una tanqueta
a los del ESMAD darles en la geta
Quiero prender al presidente
y que se hunda con toda su gente

Oh oh oh
Tierra infectada
Oh oh oh
Tierra infectada
Oh oh oh
Tierra infectada
Oh oh oh

Oh oh oh
Tierra infectada
Oh oh oh
Tierra infectada
Oh oh oh
Tierra infectada
Oh oh oh`,
  },
  {
    numero: '04',
    titulo: 'Vomitrón',
    youtubeId: 'L39gV8wl6sA',
    imagen: '/caratula.jpg',
    letra: `En urgencias yo me encuentro
pobres cerdos, no hay acuerdo
Tanta espera e' mala gana
al que atienden vale nada

Escuche un sonido raro
sucio, putrido y amargado
Grita grande como un cerdo
huele y hasta sabe eso

¡Vomitrón, vomitrón!
¡Vomitrón, vomitrón!
¡Vomitrón, vomitrón!
¡Vomitrón, vomitrón!

Con las horas no descansa
tiene manchada su bata
Grandes marcas, verdes oscuras
da mas asco su presencia

El paciente está perdido
solo escucho su rugido
Aire el pobre lleva acuestas
muerto en vomito se queda

¡Vomitrón, vomitrón!
¡Vomitrón, vomitrón!
¡Vomitrón, vomitrón!
¡Vomitrón, vomitrón!`,
  },
  {
    numero: '05',
    titulo: 'Chica Ruda, Puerca',
    youtubeId: 'Ugg3f4N2j1k',
    imagen: '/caratula.jpg',
    letra: `Martes nuevamente ella sale de su casa
chica ruda puerca en el trago se revuelca
saca su botella también su papeleta
vive siempre turra a beber nunca se niega

Lalalalalalalalalalalala
Chirringa
Lalalalalalalalalalalala
Chirreta
Lalalalalalalalalalalala
Lalalalalalalalalalalala

Martes nuevamente ella sale de su casa
chica ruda puerca en el trago se revuelca
saca su botella también su papeleta
vive siempre turra a beber nunca se niega

Lalalalalalalalalalalala
Chirringa
Lalalalalalalalalalalala
Chirreta
Lalalalalalalalalalalala
Lalalalalalalalalalalala

Chica ruda puerca, puerca, puerca, puerca
Chica ruda puerca, puerca, puerca, puerca
Chica ruda, chica ruda, chica ruda puerca`,
  },
  {
    numero: '06',
    titulo: 'Una Borrachera con Chapil',
    youtubeId: 'Phwc0XSxvAk',
    imagen: '/caratula.jpg',
    letra: `Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil

Estoy re loco en el parque
tomando y fumando peche
que se acerque el que lo pegue
tengo hierba de la verde

Disculpe señor agente
devuelvame la bareta
disculpe señor agente
vamos a darnos en la geta

Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil

Se devuelve el puto tombo
quiere darme con su teiser
se devuelve el puto cerdo
caigo tieso al pavimento

Me llevan a la UPJ
me quitan hasta las botas
me encierran con un veneco
puto gobierno de ineptos

Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil

Me pasan a otra celda
llena de ñangas aletas
me quieren quitar la luca
me quieren dar en la nuca

Pero les roté un bareto
y ahí si me dejaron quieto
salgo al fin del calabozo
me va a recoger un socio

Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil
Una borrachera con chapil`,
  },
];

/* ============================================================
   ESTADO GLOBAL DE LA MÚSICA (a nivel de módulo)
   Vive FUERA de los componentes: sobrevive al cierre del panel
   y lo comparten el tracklist (panel) y el MiniPlayer (App).
   ============================================================ */
const estado = {
  index: null, // canción activa (o null)
  pausado: false,
  tiempo: 0,
  duracion: 0,
  volumen: 80,
  repite: false,
  aleatorio: false,
  oyentes: new Set(),
  // El MiniPlayer registra aquí cómo enviar comandos al iframe.
  enviar: null,
};

function notificar() {
  estado.oyentes.forEach((fn) => fn({ ...estado }));
}

export function suscribir(fn) {
  estado.oyentes.add(fn);
  return () => estado.oyentes.delete(fn);
}

function comando(func, args = []) {
  if (estado.enviar) estado.enviar(func, args);
}

export function reproducir(index) {
  estado.index = index;
  estado.pausado = false;
  estado.tiempo = 0;
  estado.duracion = 0;
  notificar();
}

export function detener() {
  comando('stopVideo');
  estado.index = null;
  estado.pausado = false;
  estado.tiempo = 0;
  estado.duracion = 0;
  notificar();
}

export function alternar(index) {
  if (estado.index === index) detener();
  else reproducir(index);
}

export function alternarPausa() {
  if (estado.index === null) return;
  if (estado.pausado) comando('playVideo');
  else comando('pauseVideo');
  estado.pausado = !estado.pausado;
  notificar();
}

export function siguiente(auto = false) {
  if (estado.index === null) {
    if (auto) return;
    reproducir(0);
    return;
  }
  let proximo;
  if (estado.aleatorio) {
    if (CANCIONES.length === 1) proximo = estado.index;
    else {
      do {
        proximo = Math.floor(Math.random() * CANCIONES.length);
      } while (proximo === estado.index);
    }
  } else {
    proximo = (estado.index + 1) % CANCIONES.length;
  }
  reproducir(proximo);
}

export function anterior() {
  if (estado.index === null) return;
  if (estado.aleatorio && CANCIONES.length > 1) {
    let proximo;
    do {
      proximo = Math.floor(Math.random() * CANCIONES.length);
    } while (proximo === estado.index);
    reproducir(proximo);
    return;
  }
  reproducir((estado.index - 1 + CANCIONES.length) % CANCIONES.length);
}

export function alternarAleatorio() {
  estado.aleatorio = !estado.aleatorio;
  notificar();
}

export function alternarRepeticion() {
  estado.repite = !estado.repite;
  notificar();
}

export function buscar(porcentaje) {
  if (estado.index === null || !estado.duracion) return;
  const segundos = (porcentaje / 100) * estado.duracion;
  comando('seekTo', [segundos, true]);
  estado.tiempo = segundos;
  notificar();
}

export function cambiarVolumen(valor) {
  estado.volumen = valor;
  comando('setVolume', [valor]);
  notificar();
}

/* Actualiza el progreso con lo que reporta el player de YouTube. */
function actualizarProgreso(tiempo, duracion) {
  estado.tiempo = tiempo || 0;
  if (duracion) estado.duracion = duracion;
  notificar();
}

/* Formatea segundos a m:ss. */
function formatearTiempo(segundos) {
  if (!segundos || Number.isNaN(segundos)) return '0:00';
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ============================================================
   MiniPlayer — reproductor de YouTube VISIBLE y persistente.
   Se monta en App.js (fuera del panel de Música) para que la
   música no se corte al navegar. Cumple el mínimo de YouTube
   (200px de ancho). Es el único iframe; todo lo controla la
   interfaz del panel vía postMessage (enablejsapi=1).
   ============================================================ */
export function MiniPlayer() {
  const [est, setEst] = useState({ ...estado });
  const iframe = useRef(null);

  useEffect(() => suscribir(setEst), []);

  /* Registra el emisor de comandos (postMessage al iframe) y activa
     el canal de escucha: YouTube solo REPORTA el progreso
     (infoDelivery) si el player recibe el mensaje 'listening'. */
  useEffect(() => {
    const alIframe = (func, args = []) => {
      iframe.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    };
    estado.enviar = alIframe;

    const activarEscucha = () => {
      iframe.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'listening', id: 'tejas', channel: 'widget' }),
        '*'
      );
    };
    /* REAPLICAR VOLUMEN: cada iframe nuevo de YouTube arranca con el
       volumen por defecto (100) y NO respeta el que el usuario puso.
       Al montar (y re-montar por cambio de canción) se vuelve a enviar
       setVolume con el valor guardado en el estado global. Se repite
       varias veces porque YouTube lo ignora hasta que el player
       termina de inicializarse. */
    const reaplicarVolumen = () => {
      alIframe('setVolume', [estado.volumen]);
    };
    const volumenes = [500, 1500, 3000, 6000].map((ms) =>
      setTimeout(reaplicarVolumen, ms)
    );

    const temporizador = setTimeout(activarEscucha, 1500);
    const reintento = setInterval(activarEscucha, 5000);

    return () => {
      estado.enviar = null;
      clearTimeout(temporizador);
      clearInterval(reintento);
      volumenes.forEach(clearTimeout);
    };
  }, []);

  /* Escucha los reportes del player: progreso y fin de canción. */
  useEffect(() => {
    const alMensaje = (e) => {
      if (!e.origin.includes('youtube.com') && !e.origin.includes('youtube-nocookie.com')) return;
      let datos = e.data;
      if (typeof datos === 'string') {
        try { datos = JSON.parse(datos); } catch (err) { return; }
      }
      if (!datos || typeof datos !== 'object') return;
      const info = datos.info || {};
      if (typeof info.currentTime === 'number') {
        actualizarProgreso(info.currentTime, info.duration);
      }
      // playerState 0 = ENDED: terminó la canción.
      if (info.playerState === 0 && estado.index !== null) {
        if (estado.repite) {
          comando('seekTo', [0, true]);
          comando('playVideo');
        } else {
          siguiente(true);
        }
      }
    };
    window.addEventListener('message', alMensaje);
    return () => window.removeEventListener('message', alMensaje);
  }, []);

  /* Sondeo del tiempo: YouTube solo reporta infoDelivery al cambiar
     de estado, no continuamente. Para la barra pedimos
     getCurrentTime cada segundo (llega por el canal 'listening'). */
  useEffect(() => {
    const sondeo = setInterval(() => {
      if (est.index !== null && !est.pausado) {
        comando('getCurrentTime');
      }
    }, 1000);
    return () => clearInterval(sondeo);
  }, [est.index, est.pausado]);

  /* REAPLICAR VOLUMEN AL CAMBIAR DE CANCIÓN: el iframe se re-monta
     (key=index) y YouTube arranca con su volumen por defecto (100).
     Este efecto vuelve a enviar setVolume con el valor guardado en
     el estado global, varias veces, porque YouTube lo ignora hasta
     que el player termina de inicializarse. */
  useEffect(() => {
    const aplicar = [200, 1200, 2800, 5500].map((ms) =>
      setTimeout(() => {
        iframe.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'setVolume', args: [estado.volumen] }),
          '*'
        );
      }, ms)
    );
    return () => aplicar.forEach(clearTimeout);
  }, [est.index]);

  if (est.index === null) return null;
  const cancion = CANCIONES[est.index];

  return (
    <div className="mini-player" aria-label="Reproductor de Los Tejas Punk">
      <div className="mini-player__cabecera">
        <span className="mini-player__nombre">
          {cancion.numero} · {cancion.titulo}
        </span>
        <button
          type="button"
          className="mini-player__cerrar"
          aria-label="Detener música"
          onClick={detener}
        >
          ✕
        </button>
      </div>
      <iframe
        ref={iframe}
        key={est.index}
        className="mini-player__iframe"
        title={`Reproduciendo ${cancion.titulo}`}
        src={`https://www.youtube.com/embed/${cancion.youtubeId}?enablejsapi=1&autoplay=1&playsinline=1&rel=0&origin=${window.location.origin}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

/* ============================================================
   PerillaVolumen — perilla giratoria estilo guitarra.
   Se controla: clic + arrastre (siguiendo el ángulo), rueda del
   mouse, teclas flecha, y doble clic para silenciar.
   ============================================================ */
const GRADOS = 135;

function Perilla({
  valor,
  onChange,
  etiqueta = 'Volumen',
  formato = (v) => `${v}%`,
  min = 0,
  max = 100,
  compacta = false,
  conMute = false,
}) {
  const arrastre = useRef(null);
  const [silenciado, setSilenciado] = useState(false);
  const valorPrevio = useRef(valor);

  const desdePantalla = (target, clientX, clientY) => {
    const rect = target.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const ang = (Math.atan2(clientX - cx, cy - clientY) * 180) / Math.PI;
    const limitado = Math.max(-GRADOS, Math.min(GRADOS, ang));
    return Math.round(((limitado + GRADOS) / (GRADOS * 2)) * 100);
  };

  const mover = (e) => {
    if (!arrastre.current) return;
    e.preventDefault();
    onChange(desdePantalla(arrastre.current, e.clientX, e.clientY));
  };

  const empezar = (e) => {
    e.preventDefault();
    arrastre.current = e.currentTarget;
    onChange(desdePantalla(e.currentTarget, e.clientX, e.clientY));
    const parar = () => {
      arrastre.current = null;
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', parar);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', parar);
  };

  const rueda = (e) => {
    e.preventDefault();
    const paso = e.deltaY < 0 ? 5 : -5;
    onChange(Math.max(0, Math.min(100, valor + paso)));
  };

  const alternarMute = () => {
    if (!conMute) return;
    if (silenciado) {
      setSilenciado(false);
      onChange(valorPrevio.current);
    } else {
      valorPrevio.current = valor;
      setSilenciado(true);
      onChange(0);
    }
  };

  const teclas = (e) => {
    let nuevo = null;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') nuevo = valor + (max - min) / 20;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') nuevo = valor - (max - min) / 20;
    else if (e.key === 'Home') nuevo = min;
    else if (e.key === 'End') nuevo = max;
    if (nuevo !== null) {
      e.preventDefault();
      onChange(Math.max(min, Math.min(max, nuevo)));
    }
  };

  const rotPara = (v) => -GRADOS + ((v - min) / (max - min)) * GRADOS * 2;

  const rotacion = rotPara(valor);
  const arco = (angulo) => {
    const rad = (angulo * Math.PI) / 180;
    return `${24 + 15 * Math.sin(rad)} ${24 - 15 * Math.cos(rad)}`;
  };
  const grandeArco = (valor - min) / (max - min) > 0.5 ? 1 : 0;

  return (
    <div className={`musica-volumen${compacta ? ' perilla-chica' : ''}`}>
      <span className="volumen-nombre">Volumen</span>
      <svg
        className={`volumen-perilla${silenciado ? ' mute' : ''}`}
        viewBox="0 0 48 48"
        width={compacta ? 36 : 44}
        height={compacta ? 36 : 44}
        role="slider"
        tabIndex={0}
        aria-label={etiqueta}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={valor}
        aria-valuetext={silenciado ? 'Silenciado' : formato(valor)}
        onPointerDown={empezar}
        onWheel={rueda}
        onDoubleClick={alternarMute}
        onKeyDown={teclas}
      >
        <path
          className="perilla-pista"
          d={`M ${arco(-GRADOS)} A 15 15 0 1 1 ${arco(GRADOS)}`}
          fill="none"
        />
        {valor > min && (
          <path
            className="perilla-arco"
            d={`M ${arco(-GRADOS)} A 15 15 0 ${grandeArco} 1 ${arco(rotacion)}`}
            fill="none"
          />
        )}
        <circle className="perilla-cuerpo" cx="24" cy="24" r="11" />
        <g transform={`rotate(${rotacion} 24 24)`}>
          <circle className="perilla-indicador" cx="24" cy="15.5" r="2.2" />
        </g>
      </svg>
      <span className="volumen-valor">{silenciado ? 'MUTE' : formato(valor)}</span>
    </div>
  );
}

/* ============================================================
   Musica — panel con portada del álbum, tracklist, controles,
   progreso y letras. La apariencia es la de siempre; el motor
   de audio es YouTube (mini-player persistente vía API).
   ============================================================ */
function Musica({ onClose }) {
  const [est, setEst] = useState({ ...estado });
  /* Vista ampliada de la portada: true mientras el usuario mira el arte. */
  const [portadaGrande, setPortadaGrande] = useState(false);

  useEffect(() => suscribir(setEst), []);

  const {
    index: reproduciendo,
    pausado,
    tiempo,
    duracion,
    volumen,
    repite,
    aleatorio,
  } = est;

  const progreso = duracion > 0 ? (tiempo / duracion) * 100 : 0;

  return (
    <section
      id="musica"
      className="musica-panel"
      aria-labelledby="musica-titulo"
      role="dialog"
      aria-modal="false"
    >
      <div className="musica-cabecera">
        <h2 id="musica-titulo" className="musica-titulo">
          Música
        </h2>
        <button type="button" className="musica-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      {/* ===== CABECERA 1: PORTADA DEL ÁLBUM =====
          Solo se muestra cuando NO suena ninguna canción. */}
      {reproduciendo === null && (
        <div className="album-portada">
          <div className="album-portada__imagen-bloque">
            <img
              className="album-portada__imagen"
              src="/caratula.jpg"
              alt="Portada del álbum Los Tejas Vol I"
            />
            {/* Botón "Ver": abre el arte en grande para apreciar la portada. */}
            <button
              type="button"
              className="album-portada__ver"
              onClick={() => setPortadaGrande(true)}
            >
              ▸ Ver el arte
            </button>
          </div>
          <div className="album-portada__info">
            <span className="album-portada__etiqueta">EP · 6 Pistas</span>
            <h3 className="album-portada__nombre">Los Tejas Vol I</h3>
            <p className="album-portada__frase">Escuchar Los Tejas Vol I</p>
            <dl className="album-portada__datos">
              <div className="album-portada__fila">
                <dt>Principal:</dt>
                <dd>Los Tejas</dd>
              </div>
              <div className="album-portada__fila album-portada__fila--larga">
                <dt>Compositores:</dt>
                <dd>
                  Carlos Augusto Muñoz Ledezma
                  <br />
                  John Bryan Benavides Bolaños
                  <br />
                  José Sebastian Restrepo Muñoz
                </dd>
              </div>
              <div className="album-portada__fila">
                <dt>Género:</dt>
                <dd>Punk</dd>
              </div>
              <div className="album-portada__fila">
                <dt>Subgénero:</dt>
                <dd>Punk</dd>
              </div>
              <div className="album-portada__fila">
                <dt>Tipo:</dt>
                <dd>EP</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* ===== CABECERA 2: CANCIÓN ACTIVA =====
          Portada + título + letra de la canción que suena. */}
      {reproduciendo !== null && (
        <div className="reproduciendo-ahora">
          <img
            className="reproduciendo-imagen"
            src={encodeURI(CANCIONES[reproduciendo].imagen || '/caratula.jpg')}
            alt={`Portada de ${CANCIONES[reproduciendo].titulo}`}
          />
          <div className="reproduciendo-info">
            <span className="reproduciendo-etiqueta">
              {pausado ? 'EN PAUSA' : 'SONANDO AHORA'}
            </span>
            <span className="reproduciendo-titulo">
              {CANCIONES[reproduciendo].titulo}
            </span>
          </div>
          <pre className="reproduciendo-letra">
            {CANCIONES[reproduciendo].letra}
          </pre>
        </div>
      )}

      {/* ===== Barra del reproductor: progreso + controles + volumen ===== */}
      <div className="musica-player">
        {reproduciendo !== null && (
          <div className="musica-progreso">
            <span className="progreso-tiempo">{formatearTiempo(tiempo)}</span>
            <input
              type="range"
              className="progreso-slider"
              min="0"
              max="100"
              step="0.1"
              value={progreso}
              onChange={(e) => buscar(Number(e.target.value))}
              aria-label="Progreso de la canción"
            />
            <span className="progreso-tiempo">{formatearTiempo(duracion)}</span>
          </div>
        )}

        <div className="musica-controles">
          {/* Aleatorio (shuffle) */}
          <button
            type="button"
            className={`control-btn control-pequeno${aleatorio ? ' activo' : ''}`}
            aria-label="Orden aleatorio"
            aria-pressed={aleatorio}
            title="Aleatorio"
            onClick={alternarAleatorio}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M16 3h5v5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 20L21 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M21 16v5h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M15 15l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M4 4l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            className="control-btn"
            aria-label="Canción anterior"
            disabled={reproduciendo === null}
            onClick={anterior}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 5h2v14H6z" fill="currentColor" />
              <path d="M20 5v14L8 12z" fill="currentColor" />
            </svg>
          </button>

          <button
            type="button"
            className="control-btn control-principal"
            aria-label={pausado ? 'Reanudar' : 'Pausar'}
            disabled={reproduciendo === null}
            onClick={alternarPausa}
          >
            {pausado ? (
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                <path d="M8 5v14L19 12z" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                <path d="M7 5h4v14H7z" fill="currentColor" />
                <path d="M13 5h4v14h-4z" fill="currentColor" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="control-btn"
            aria-label="Canción siguiente"
            disabled={reproduciendo === null}
            onClick={() => siguiente()}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M16 5h2v14h-2z" fill="currentColor" />
              <path d="M4 5v14l12-7z" fill="currentColor" />
            </svg>
          </button>

          {/* Repetir (repeat) */}
          <button
            type="button"
            className={`control-btn control-pequeno${repite ? ' activo' : ''}`}
            aria-label={repite ? 'Desactivar repetir' : 'Repetir canción'}
            aria-pressed={repite}
            title="Repetir"
            onClick={alternarRepeticion}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M17 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 11v-1a4 4 0 0 1 4-4h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M7 22l-4-4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M21 13v1a4 4 0 0 1-4 4H3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <Perilla
            valor={volumen}
            conMute
            etiqueta="Volumen"
            onChange={cambiarVolumen}
          />
        </div>
      </div>

      {/* Tracklist: lista semántica con las canciones */}
      <ol className="musica-lista">
        {CANCIONES.map(({ numero, titulo }, index) => {
          const sonando = reproduciendo === index;
          return (
            <li key={numero} className={`musica-cancion${sonando ? ' sonando' : ''}`}>
              <button
                type="button"
                className="musica-cancion-btn"
                aria-label={sonando ? `Detener ${titulo}` : `Reproducir ${titulo}`}
                aria-pressed={sonando}
                onClick={() => alternar(index)}
              >
                <span className="cancion-numero">{numero}</span>
                <span className="cancion-titulo">{titulo}</span>
                {/* Ícono: nota musical normal, X cuando está sonando */}
                <svg
                  className="cancion-play"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden="true"
                >
                  {sonando && !pausado ? (
                    <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                      <path d="M6 6l12 12" />
                      <path d="M18 6L6 18" />
                    </g>
                  ) : sonando && pausado ? (
                    <path d="M8 5v14L19 12z" fill="currentColor" />
                  ) : (
                    <>
                      <path
                        d="M9 18V6l10-2v12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle cx="6.5" cy="18" r="2.4" fill="currentColor" />
                      <circle cx="16.5" cy="16" r="2.4" fill="currentColor" />
                    </>
                  )}
                </svg>
                <span className="cancion-duracion">
                  {sonando ? (pausado ? 'PAUSA' : 'SONANDO') : 'PLAY'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* ===== ESCÚCHANOS EN: plataformas de streaming =====
          Debajo de la portada / canción, con el nombre del Vol. 1. */}
      <div className="musica-plataformas">
        <span className="musica-plataformas__titulo">Escúchanos en</span>
        <div className="musica-plataformas__fila">
          <a
            className="plataforma-btn plataforma-btn--spotify"
            href="https://open.spotify.com/intl-es/artist/5wNLi519lN3mmYUQbTovgC"
            target="_blank"
            rel="noreferrer noopener"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="currentColor" />
              <path d="M7 9.5c3.5-1 7-.5 9.8 1.2M7.4 12.4c2.9-.8 5.8-.4 8.2 1M7.8 15.2c2.3-.6 4.6-.3 6.5.8" fill="none" stroke="#141414" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Spotify
          </a>
          <a
            className="plataforma-btn plataforma-btn--apple"
            href="https://music.apple.com/es/artist/los-tejas/6828780755"
            target="_blank"
            rel="noreferrer noopener"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M16.7 12.8c0-2.4 2-3.5 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.5-.2-2.9.9-3.6.9-.7 0-1.9-.9-3.1-.8-1.6 0-3.1.9-3.9 2.4-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.7 2.4 3 2.4 1.2 0 1.6-.8 3.1-.8 1.4 0 1.8.8 3.1.8 1.3 0 2.1-1.2 2.9-2.3.9-1.3 1.3-2.6 1.3-2.7 0 0-2.5-1-2.6-4.2zM14.4 5.9c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.8-1.5z" fill="currentColor" />
            </svg>
            Apple Music
          </a>
          <a
            className="plataforma-btn plataforma-btn--soundcloud"
            href="https://soundcloud.com/lostejaspunk"
            target="_blank"
            rel="noreferrer noopener"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M2 16v-3c0-.3.2-.5.5-.5s.5.2.5.5v3h-.5L2 16zm2 0v-4c0-.3.2-.5.5-.5s.5.2.5.5v4H4zm2 0v-5c0-.3.2-.5.5-.5s.5.2.5.5v5H6zm2 0V9.5C6.5 9.2 7 9 7.5 9c1 0 2 .6 2.5 1.5.4-.2.8-.3 1.3-.3 1.7 0 3.1 1.3 3.3 3h.4c1.1 0 2 .9 2 2s-.9 2-2 2H6zm12.5-3.2c.3-.2.7-.3 1-.3 1.4 0 2.5 1.1 2.5 2.5s-1.1 2.5-2.5 2.5h-1c.2-.5.3-1 .3-1.5 0-1.3-.9-2.4-2.3-3.2z" fill="currentColor" />
            </svg>
            SoundCloud
          </a>
          <a
            className="plataforma-btn plataforma-btn--youtube"
            href="https://www.youtube.com/@lostejaspunk"
            target="_blank"
            rel="noreferrer noopener"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" />
              <path d="M10 9.2V14.8L15 12z" fill="#141414" />
            </svg>
            YouTube
          </a>
        </div>
      </div>


      {/* ===== VISTA AMPLIADA DE LA PORTADA =====
          Se superpone a toda la página al pulsar "Ver".
          Muestra el arte a la mayor resolución disponible.
          Se cierra con el botón o haciendo clic en el fondo. */}
      {portadaGrande && (
        <div
          className="album-ampliar"
          role="dialog"
          aria-modal="true"
          aria-label="Portada del álbum Los Tejas Vol I ampliada"
          onClick={() => setPortadaGrande(false)}
        >
          <div className="album-ampliar__caja" onClick={(e) => e.stopPropagation()}>
            <img
              className="album-ampliar__imagen"
              src="/caratula.jpg"
              alt="Arte del álbum Los Tejas Vol I"
            />
            <p className="album-ampliar__pie">
              Los Tejas Vol I — Los Tejas · Punk
            </p>
            <button
              type="button"
              className="album-ampliar__cerrar"
              onClick={() => setPortadaGrande(false)}
            >
              ✕ Cerrar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default Musica;
