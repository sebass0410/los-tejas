import './App.css';
import { useEffect, useState } from 'react';
import BarraDeTarjetas from './components/BarraDeTarjetas';
import CarruselPortadas from './components/CarruselPortadas';
import Videos from './components/Videos';
import CarruselLogos from './components/CarruselLogos';
import Rds from './components/Rds';
import Musica from './components/Musica';
import Nosotros from './components/Nosotros';
import Shows from './components/Shows';
import Foro from './components/Foro';
import Tienda from './components/Tienda';
import Contactos from './components/Contactos';
import Hamburguesa from './components/Hamburguesa';
import Notificaciones from './components/Notificaciones';
import Registro from './components/Registro';
import Retos from './components/Retos';
import { CLAVE_SESION, leerApodo } from './components/Hamburguesa';
import BotonCanal from './components/BotonCanal';
import Advertencia, { CLAVE_MEMORIA } from './components/Advertencia';
import { MiniPlayer } from './components/Musica';
import RetornoPago from './components/RetornoPago';

/* Fondo servido desde la carpeta public/.
   PUBLIC_URL respeta el "homepage" de package.json, así que funciona igual
   en desarrollo y en producción. Si cambias public/fondo.png, basta con
   recargar: ya no hay que tocar el código. */
const fondoPagina = `${process.env.PUBLIC_URL}/fondo.png`;

function App() {
  /* Carrito de compras: array de items {id, nombre, precio, cantidad, tale}.
     Lo llena el panel Tienda y lo muestra el badge del botón de la barra. */
  const [carrito, setCarrito] = useState([]);

  /* Agrega un producto al carrito. Si ya estaba (mismo id + talle), suma cantidad. */
  const agregarAlCarrito = (producto) => {
    setCarrito((prev) => {
      const existente = prev.find(
        (item) => item.id === producto.id && item.talle === producto.talle
      );
      if (existente) {
        return prev.map((item) =>
          item === existente ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  /* Identifica un ítem del carrito: producto + talle (la variante). */
  const mismaLinea = (a, b) =>
    a.id === b.id && (a.talle || null) === (b.talle || null);

  /* Cambia la cantidad de una línea del carrito.
     - cantidad <= 0 → elimina el producto.
     - `maximo` (stock disponible) limita el aumento, si se conoce. */
  const cambiarCantidad = (producto, cantidad, maximo) => {
    setCarrito((prev) => {
      const linea = prev.find((item) => mismaLinea(item, producto));
      if (!linea) return prev;

      let nueva = Number(cantidad);
      if (!Number.isFinite(nueva)) return prev;
      if (maximo !== undefined && maximo !== null) {
        nueva = Math.min(nueva, Number(maximo));
      }

      if (nueva <= 0) {
        return prev.filter((item) => !mismaLinea(item, producto));
      }
      return prev.map((item) =>
        mismaLinea(item, producto) ? { ...item, cantidad: nueva } : item
      );
    });
  };

  /* Quita por completo una línea del carrito. */
  const quitarDelCarrito = (producto) => {
    setCarrito((prev) => prev.filter((item) => !mismaLinea(item, producto)));
  };

  /* Vacía el carrito. */
  const vaciarCarrito = () => setCarrito([]);
  /* Sección abierta: '' = home normal. Al pulsar la tarjeta "Música"
     se pone 'musica' y el panel del tracklist aparece en el hero.
     El botón "✕ Volver" del panel la vuelve a poner en ''. */
  const [seccionAbierta, setSeccionAbierta] = useState('');

  /* ===== NOTIFICACIONES de la campana 🔔 =====
     Cada aviso: { id, tipo, texto, leido }.
     Se derivan del estado general:
     - tipo 'registro': hay artículos en el carrito pero no hay sesión.
     - tipo 'pago': hay artículos pendientes por pagar.
     - tipo 'foro': llegó una respuesta de otro usuario en el foro. */
  const [avisos, setAvisos] = useState([]);

  /* Marca todos los avisos como leídos (al abrir el panel de la campana). */
  const verNotificaciones = () => {
    setAvisos((prev) => prev.map((a) => ({ ...a, leido: true })));
  };

  /* Suma un aviso de respuesta del foro (lo llama el panel Foro). */
  const nuevaRespuestaForo = (texto) => {
    setAvisos((prev) => [
      { id: `foro-${Date.now()}`, tipo: 'foro', texto, leido: false },
      ...prev,
    ]);
  };

  /* ===== SESIÓN (registro/login) =====
     Se guarda en localStorage (misma clave que el hamburguesa).
     El estado local fuerza el re-render al iniciar/cerrar sesión
     para que la campana y el menú actualicen sus avisos al instante. */
  const [sesion, setSesion] = useState(() => {
    try {
      return localStorage.getItem(CLAVE_SESION) === 'si';
    } catch (e) {
      return false;
    }
  });

  /* Apodo de la cuenta activa. Se guarda ACÁ porque Hamburguesa borra la
     clave del apodo al cerrar sesión: así App todavía sabe a quién despedir. */
  const [apodoSesion, setApodoSesion] = useState(() => (leerApodo() || ''));

  const marcarSesionActiva = (nombre) => {
    setSesion(true);
    setApodoSesion(nombre || leerApodo() || '');
  };

  /* ===== AVISO DE CIERRE DE SESIÓN =====
     Al pulsar "Cerrar sesión" en el menú se muestra un cartel flotante
     que confirma que la sesión terminó. Se borra solo a los segundos. */
  const [avisoSesion, setAvisoSesion] = useState(null);

  useEffect(() => {
    if (!avisoSesion) return undefined;
    const timer = window.setTimeout(() => setAvisoSesion(null), 3500);
    return () => window.clearTimeout(timer);
  }, [avisoSesion]);

  /* Cierre de sesión desde el menú: App deja de considerar la sesión activa
     (la marca de localStorage la borra el propio Hamburguesa) y confirma
     al usuario que ya salió de su cuenta. */
  const cerrarSesion = (nombre) => {
    /* Hamburguesa pasa el apodo como argumento (lo lee de localStorage antes
       de borrar la clave). Si no llegara, se usa la copia en el estado. */
    let apodo = nombre || apodoSesion || '';
    if (!apodo) apodo = leerApodo() || '';
    setSesion(false);
    setAvisoSesion(
      apodo
        ? `Cerraste sesión. ¡Hasta la próxima, ${apodo}!`
        : 'Cerraste sesión correctamente.'
    );
    setApodoSesion('');
  };

  /* Advertencia +18: pantalla de prevención (drogas, violencia, exceso)
     que se muestra ANTES de la página. Solo se pregunta la primera vez:
     si el visitante ya aceptó, localStorage lo recuerda y entra directo.
     Mientras no haya aceptado, advertenciaVisible queda en true y la
     pantalla tapa todo el sitio. */
  const [advertenciaVisible, setAdvertenciaVisible] = useState(() => {
    try {
      return localStorage.getItem(CLAVE_MEMORIA) !== 'si';
    } catch (e) {
      return true; /* Si localStorage está bloqueado, se pregunta igual. */
    }
  });

  /* Avisos automáticos derivados del carrito y de la sesión:
     - sin registro: hay merch en el carrito pero no iniciaste sesión.
     - pendiente por pagar: hay artículos esperando el pago.
     (La sesión se lee del mismo localStorage que usa el hamburguesa.) */
  const haySesion = sesion;
  const hayCarritoPendiente = carrito.length > 0;

  const avisosAutomaticos = [];
  if (hayCarritoPendiente) {
    avisosAutomaticos.push({
      id: 'pago-pendiente',
      tipo: 'pago',
      texto: `Tenés ${carrito.length} ${
        carrito.length === 1 ? 'artículo' : 'artículos'
      } pendiente${carrito.length === 1 ? '' : 's'} por pagar en la tienda.`,
      leido: false,
    });
    if (!haySesion) {
      avisosAutomaticos.push({
        id: 'sin-registro',
        tipo: 'registro',
        texto:
          'No te registraste en la plataforma: registrate para poder pagar tu compra.',
        leido: false,
      });
    }
  }

  /* Todos los avisos: automáticos (carrito/sesión) + los del foro. */
  const todosLosAvisos = [...avisosAutomaticos, ...avisos];

  return (
    <div
      className="App"
      style={{ backgroundImage: `url(${fondoPagina})` }}
    >
      {/* Pantalla de prevención +18: se muestra primero y tapa toda la
          página hasta que el visitante confirma que es mayor de edad. */}
      {advertenciaVisible && (
        <Advertencia alEntrar={() => setAdvertenciaVisible(false)} />
      )}

      {/* Barra superior: menú hamburguesa + logo + carrito.
          El logo rotativo (components/CarruselLogos.jsx) vive ahora AQUÍ,
          en medio de los dos botones, en lugar de en el banner. */}
      <header className="top-bar">
        {/* Menú hamburguesa: ☰ + desplegable (Inicio, Retos, sesión).
            Iniciar/Registrarse abren el panel de Registro. */}
        <Hamburguesa
          key={sesion ? 'sesion-si' : 'sesion-no'}
          sesion={sesion}
          onInicio={() => setSeccionAbierta('')}
          onReto1={() => setSeccionAbierta('reto-cancion')}
          onReto2={() => setSeccionAbierta('reto-web')}
          onIniciarSesion={() => setSeccionAbierta('login')}
          onRegistrarse={() => setSeccionAbierta('registro')}
          onCerrarSesion={cerrarSesion}
        />
        <CarruselLogos />
        {/* Campana de notificaciones: respuestas del foro, pagos
            pendientes y aviso de registro. Reemplaza al carrito 🛒
            (el carrito ahora vive dentro del panel de la Tienda). */}
        <Notificaciones
          avisos={todosLosAvisos}
          onVer={verNotificaciones}
          onAbrir={() => {
            /* Si el aviso dominante es de compra, la campana lleva a la tienda. */
            if (hayCarritoPendiente) setSeccionAbierta('tienda');
          }}
        />
      </header>

      {/* Contenido principal: portadas de la banda + accesos rápidos. */}
      <main className="main-content">
        <section id="inicio" className="hero">
          {/* Portadas: se cambian deslizando, con las flechas ‹ › o los puntos. */}
          <CarruselPortadas />

          {/* Accesos rápidos: carrusel deslizable de tarjetas.
              onSelect hace que las tarjetas sin url se vuelvan botones. */}
          <BarraDeTarjetas
            activa={seccionAbierta}
            onSelect={(id) => {
              if (id === 'musica') {
                setSeccionAbierta('musica');
              }
              if (id === 'nosotros') {
                setSeccionAbierta('nosotros');
              }
              if (id === 'shows') {
                setSeccionAbierta('shows');
              }
              if (id === 'tienda') {
                setSeccionAbierta('tienda');
              }
              if (id === 'foro') {
                setSeccionAbierta('foro');
              }
              if (id === 'contacto') {
                setSeccionAbierta('contacto');
              }
            }}
          />

          {/* Panel de Música: se muestra SIEMPRE debajo de las tarjetas,
              solo se monta cuando la sección está abierta. */}
          {seccionAbierta === 'musica' && (
            <Musica onClose={() => setSeccionAbierta('')} />
          )}

          {/* Panel de Nosotros: debajo de las tarjetas, igual que Música,
              solo se monta cuando la sección está abierta. */}
          {seccionAbierta === 'nosotros' && (
            <Nosotros onClose={() => setSeccionAbierta('')} />
          )}

          {/* Panel de Shows: línea de tiempo interactiva, debajo de las
              tarjetas, igual que Música y Nosotros. */}
          {seccionAbierta === 'shows' && (
            <Shows onClose={() => setSeccionAbierta('')} />
          )}

          {/* Panel de Foro: tablón de anuncios. onNuevaRespuesta avisa
              a la campana cuando otro usuario respondió a un tema. */}
          {seccionAbierta === 'foro' && (
            <Foro
              onClose={() => setSeccionAbierta('')}
              onNuevaRespuesta={nuevaRespuestaForo}
            />
          )}

          {/* Panel de Tienda: merch en tarjetas + carrito compartido con
              el botón de la barra superior. */}
          {seccionAbierta === 'tienda' && (
            <Tienda
              onClose={() => setSeccionAbierta('')}
              carrito={carrito}
              agregarAlCarrito={agregarAlCarrito}
              cambiarCantidad={cambiarCantidad}
              quitarDelCarrito={quitarDelCarrito}
              vaciarCarrito={vaciarCarrito}
            />
          )}

          {/* Panel de Contactos: correo, WhatsApp, canal y redes. */}
          {seccionAbierta === 'contacto' && (
            <Contactos onClose={() => setSeccionAbierta('')} />
          )}

          {/* Ventana de Registro/Login: se abre como modal (igual que los
              retos) para crear cuenta o entrar antes de comprar. */}
          {(seccionAbierta === 'registro' || seccionAbierta === 'login') && (
            <Registro
              modoInicial={seccionAbierta === 'login' ? 'login' : 'registro'}
              onClose={() => setSeccionAbierta('')}
              alIniciarSesion={marcarSesionActiva}
            />
          )}

          {/* Panel del Reto 1: compartir una canción → TEJAS-CANCION10.
              Va aparte del Foro: los retos no tienen relación con él. */}
          {seccionAbierta === 'reto-cancion' && (
            <Retos reto="cancion" onClose={() => setSeccionAbierta('')} />
          )}

          {/* Panel del Reto 2: compartir la web → TEJAS-WEB10. */}
          {seccionAbierta === 'reto-web' && (
            <Retos reto="web" onClose={() => setSeccionAbierta('')} />
          )}
          {/* El aviso "Desliza para ver más" vive DENTRO de BarraDeTarjetas,
              así siempre queda pegado a las tarjetas aunque se abra un panel. */}

          {/* Video de la banda (embebido desde YouTube). */}
          <Videos />
        </section>
      </main>

      <footer className="footer">
        {/* Redes sociales: solo iconos (components/Rds.jsx). */}
        <Rds />

        <p>&copy; {new Date().getFullYear()} Los Tejas Punk. Todos los derechos reservados.</p>

        {/* Crédito de desarrollo: firma personal del desarrollador.
            La marca va en el logo de abajo (public/logosebass.png). */}
        <p className="footer-credito">
          <span className="footer-credito__linea">Diseño &amp; Desarrollo Web</span>
          <span className="footer-credito__autor">
            <strong>Jose Sebastián Restrepo Muñoz</strong>
          </span>
        </p>

        {/* Logo personal del desarrollador (public/logosebass.png),
            con resplandor animado. Decorativo: el nombre ya está arriba. */}
        <div
          className="footer-logo"
          aria-hidden="true"
          style={{ '--logo-mask': `url(${process.env.PUBLIC_URL}/logosebass.png)` }}
        >
          <span className="footer-logo__halo" />
          <img
            className="footer-logo__img"
            src={`${process.env.PUBLIC_URL}/logosebass.png`}
            alt=""
            width="1250"
            height="1250"
            loading="lazy"
            decoding="async"
          />
        </div>
      </footer>

      {/* Cartel de retorno de pago: al volver de Mercado Pago consulta
          el estado REAL de la orden y lo muestra. No afecta a los paneles. */}
      <RetornoPago />

      {/* Mini-reproductor persistente: vive FUERA del panel de Música
          para que la canción siga sonando al cerrar el panel y navegar. */}
      <MiniPlayer />

      {/* Botón flotante del canal de WhatsApp: siempre visible en la
          esquina inferior izquierda, fuera de todos los paneles. */}
      <BotonCanal />

      {/* Aviso de cierre de sesión: cartel flotante que confirma que la
          cuenta se cerró. Se borra solo a los 3,5 segundos o con ✕. */}
      {avisoSesion && (
        <div className="aviso-sesion" role="status" aria-live="polite">
          <span className="aviso-sesion-icono" aria-hidden="true">
            ✓
          </span>
          <p className="aviso-sesion-texto">{avisoSesion}</p>
          <button
            type="button"
            className="aviso-sesion-cerrar"
            aria-label="Cerrar aviso"
            onClick={() => setAvisoSesion(null)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default App;