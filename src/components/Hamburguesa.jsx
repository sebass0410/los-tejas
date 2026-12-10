import { useState, useRef, useEffect } from 'react';
import './Hamburguesa.css';

/* ============================================================
   Hamburguesa — botón ☰ de la esquina superior izquierda.
   ------------------------------------------------------------
   Al pulsarlo se despliega un menú con tres opciones:
   - INICIO: vuelve a la home (cierra cualquier panel abierto).
   - RETOS: despliega un SUBMENÚ debajo, dentro del mismo menú,
     con los dos retos de la banda (no está conectado al Foro):
       · Reto 1 · Comparte una canción → abre el panel del Reto 1.
       · Reto 2 · Comparte la web     → abre el panel del Reto 2.
   - INICIAR / REGISTRARSE / CERRAR SESIÓN: abren la ventana modal de
     Registro (components/Registro.jsx) para el tema de compras.
     "Iniciar sesión" la abre en modo login; "Registrarse", en modo
     registro. El estado de sesión vive en localStorage con la clave
     CLAVE_SESION (exportada acá, la comparte Registro).
   La prop `sesion` (de App) fuerza a releer localStorage al
   iniciar/cerrar sesión, así el menú actualiza sus opciones al instante
   y muestra el apodo de la cuenta activa en el pie del menú.
   El componente avisa con callbacks: onInicio, onReto1, onReto2,
   onIniciarSesion, onRegistrarse.
   ============================================================ */

/* Clave de localStorage para recordar si hay sesión iniciada. */
export const CLAVE_SESION = 'lostejas-sesion';

/* Clave del apodo de la cuenta activa (la escribe Registro). */
export const CLAVE_APODO = 'lostejas-apodo';

/* Lee el apodo guardado ('' si no hay sesión o localStorage está bloqueado). */
export function leerApodo() {
  try {
    return localStorage.getItem(CLAVE_APODO) || '';
  } catch (e) {
    return '';
  }
}

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path d="M3 5h18M3 12h18M3 19h18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

function Hamburguesa({
  sesion,
  onInicio,
  onReto1,
  onReto2,
  onIniciarSesion,
  onRegistrarse,
  onCerrarSesion,
}) {
  /* Menú abierto o cerrado. */
  const [abierto, setAbierto] = useState(false);

  /* Submenú de Retos desplegado dentro del menú. */
  const [retosAbierto, setRetosAbierto] = useState(false);

  /* Sesión: se lee de localStorage al montar (si está bloqueado, false).
     `sesion` viene de App: cada vez que cambia, se vuelve a leer la marca
     y el apodo para que el menú pase de "Iniciar sesión/Registrarse" a
     "Cerrar sesión" mostrando QUÉ cuenta está activa. */
  const [sesionIniciada, setSesionIniciada] = useState(() => {
    try {
      return localStorage.getItem(CLAVE_SESION) === 'si';
    } catch (e) {
      return false;
    }
  });

  /* Apodo de la cuenta con sesión abierta ('' si no se conoce). Se lee de
     forma perezosa al montar y se refresca cuando cambia `sesion`, sin
     pisar el valor al cerrar sesión. */
  const [apodo, setApodo] = useState(leerApodo);

  const [sesionPrevia, setSesionPrevia] = useState(sesion);
  if (sesion !== sesionPrevia) {
    setSesionPrevia(sesion);
    try {
      setSesionIniciada(localStorage.getItem(CLAVE_SESION) === 'si');
    } catch (e) {
      /* Sin localStorage: se queda como estaba. */
    }
    if (sesion) setApodo(leerApodo());
  }

  const contenedorRef = useRef(null);

  /* Cerrar el menú al pulsar fuera de él o con la tecla Escape. */
  useEffect(() => {
    if (!abierto) return undefined;
    const alClick = (e) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setAbierto(false);
        setRetosAbierto(false);
      }
    };
    const alEscape = (e) => {
      if (e.key === 'Escape') {
        setAbierto(false);
        setRetosAbierto(false);
      }
    };
    document.addEventListener('mousedown', alClick);
    document.addEventListener('keydown', alEscape);
    return () => {
      document.removeEventListener('mousedown', alClick);
      document.removeEventListener('keydown', alEscape);
    };
  }, [abierto]);

  const elegir = (accion) => {
    setAbierto(false);
    setRetosAbierto(false);
    accion();
  };

  /* Cerrar sesión: borra la marca (y el apodo) y el carrito queda para el usuario. */
  const cerrarSesion = () => {
    /* Se avisa a App PRIMERO: se lleva el apodo a su copia para el mensaje de
       despedida. Solo después se borran las claves (si se borraban antes,
       App leía '' y el aviso salía genérico). */
    const apodoActual = leerApodo();
    if (onCerrarSesion) onCerrarSesion(apodoActual);
    try {
      localStorage.removeItem(CLAVE_SESION);
      localStorage.removeItem(CLAVE_APODO);
    } catch (e) {
      /* Nada que borrar si localStorage está bloqueado. */
    }
    setSesionIniciada(false);
    setApodo('');
  };

  return (
    <div className="hamburguesa" ref={contenedorRef}>
      <button
        type="button"
        className="hamburguesa-btn icon-btn"
        aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={abierto}
        aria-haspopup="menu"
        onClick={() => setAbierto((v) => !v)}
      >
        <MenuIcon />
      </button>

      {abierto && (
        <nav className="hamburguesa-menu" role="menu" aria-label="Menú principal">
          <button
            type="button"
            role="menuitem"
            className="hamburguesa-opcion"
            onClick={() => elegir(onInicio)}
          >
            Inicio
          </button>

          {/* Retos: despliega el submenú dentro de este mismo menú. */}
          <button
            type="button"
            role="menuitem"
            aria-expanded={retosAbierto}
            aria-controls="hamburguesa-subretos"
            className={[
              'hamburguesa-opcion',
              'hamburguesa-opcion--retos',
              retosAbierto ? 'hamburguesa-opcion--abierta' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => setRetosAbierto((v) => !v)}
          >
            Retos
            <span className="hamburguesa-flecha" aria-hidden="true">
              {retosAbierto ? '▲' : '▼'}
            </span>
          </button>

          {retosAbierto && (
            <div
              id="hamburguesa-subretos"
              className="hamburguesa-submenu"
              role="menu"
              aria-label="Retos"
            >
              <button
                type="button"
                role="menuitem"
                className="hamburguesa-opcion hamburguesa-subopcion"
                onClick={() => elegir(onReto1)}
              >
                Reto 1 · Comparte una canción
              </button>
              <button
                type="button"
                role="menuitem"
                className="hamburguesa-opcion hamburguesa-subopcion"
                onClick={() => elegir(onReto2)}
              >
                Reto 2 · Comparte la web
              </button>
            </div>
          )}

          <span className="hamburguesa-separador" aria-hidden="true" />

          {/* Sesión: abrir el panel de Registro (login o crear cuenta). */}
          {sesionIniciada ? (
            <button
              type="button"
              role="menuitem"
              className="hamburguesa-opcion hamburguesa-opcion--sesion"
              onClick={() => elegir(cerrarSesion)}
            >
              Cerrar sesión
            </button>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                className="hamburguesa-opcion hamburguesa-opcion--sesion"
                onClick={() => elegir(onIniciarSesion)}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                role="menuitem"
                className="hamburguesa-opcion hamburguesa-opcion--sesion"
                onClick={() => elegir(onRegistrarse)}
              >
                Registrarse
              </button>
            </>
          )}

          <span className="hamburguesa-pie">
            {sesionIniciada
              ? apodo
                ? `Sesión activa · ${apodo}`
                : 'Sesión activa'
              : 'Sesión no iniciada'}
          </span>
        </nav>
      )}
    </div>
  );
}

export default Hamburguesa;
