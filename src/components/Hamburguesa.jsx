import { useState, useRef, useEffect } from 'react';
import './Hamburguesa.css';

/* ============================================================
   Hamburguesa — botón ☰ de la esquina superior izquierda.
   ------------------------------------------------------------
   Al pulsarlo se despliega un menú con tres opciones:
   - INICIO: vuelve a la home (cierra cualquier panel abierto).
   - RETOS: abre la sección de retos de la banda.
   - INICIAR / REGISTRARSE / CERRAR SESIÓN: abren el panel de
     Registro (components/Registro.jsx) para el tema de compras.
     El estado de sesión vive en localStorage con la clave
     CLAVE_SESION (exportada acá, la comparte Registro).
   El componente avisa con callbacks: onInicio, onRetos,
   onIniciarSesion, onRegistrarse.
   ============================================================ */

/* Clave de localStorage para recordar si hay sesión iniciada. */
export const CLAVE_SESION = 'lostejas-sesion';

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path d="M3 5h18M3 12h18M3 19h18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

function Hamburguesa({ onInicio, onRetos, onIniciarSesion, onRegistrarse }) {
  /* Menú abierto o cerrado. */
  const [abierto, setAbierto] = useState(false);

  /* Sesión: se lee de localStorage al montar (si está bloqueado, false). */
  const [sesionIniciada, setSesionIniciada] = useState(() => {
    try {
      return localStorage.getItem(CLAVE_SESION) === 'si';
    } catch (e) {
      return false;
    }
  });

  const contenedorRef = useRef(null);

  /* Cerrar el menú al pulsar fuera de él o con la tecla Escape. */
  useEffect(() => {
    if (!abierto) return undefined;
    const alClick = (e) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setAbierto(false);
      }
    };
    const alEscape = (e) => {
      if (e.key === 'Escape') setAbierto(false);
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
    accion();
  };

  /* Cerrar sesión: borra la marca y el carrito queda para el usuario. */
  const cerrarSesion = () => {
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch (e) {
      /* Nada que borrar si localStorage está bloqueado. */
    }
    setSesionIniciada(false);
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

          <button
            type="button"
            role="menuitem"
            className="hamburguesa-opcion"
            onClick={() => elegir(onRetos)}
          >
            Retos
          </button>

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
            {sesionIniciada ? 'Sesión activa' : 'Sesión no iniciada'}
          </span>
        </nav>
      )}
    </div>
  );
}

export default Hamburguesa;
