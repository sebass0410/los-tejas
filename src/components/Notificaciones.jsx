import { useState, useRef, useEffect } from 'react';
import './Notificaciones.css';

/* ============================================================
   Notificaciones — campana 🔔 de la esquina superior derecha.
   ------------------------------------------------------------
   Reemplaza al botón del carrito. Muestra un badge con la
   cantidad de avisos pendientes y al pulsarla despliega un
   panel con el detalle. Los avisos llegan como un array:
     { id, tipo, texto }
   Tipos soportados (solo cambia el color del punto):
     - 'foro'      → respuesta de otro usuario en el foro
     - 'pago'      → artículo pendiente por pagar
     - 'registro'  → no te registraste en la plataforma
   Al abrir el panel, App puede marcar los avisos como leídos
   (onVerNotificaciones) para que el badge baje a cero.
   ============================================================ */

const CampanaIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path
      d="M12 3a6 6 0 0 0-6 6v3.6c0 .5-.2 1-.5 1.4L4 16.2c-.6.8 0 1.8 1 1.8h14c1 0 1.6-1 1-1.8l-1.5-2.2a2.4 2.4 0 0 1-.5-1.4V9a6 6 0 0 0-6-6z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M9.8 20.2a2.4 2.4 0 0 0 4.4 0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

function Notificaciones({ avisos = [], onAbrir, onVer }) {
  /* Panel abierto o cerrado. */
  const [abierto, setAbierto] = useState(false);

  const contenedorRef = useRef(null);

  /* Cerrar el panel al pulsar fuera o con Escape. */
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

  /* Al abrir el panel avisamos al padre (marca leídos) una sola vez. */
  const abrirPanel = () => {
    const proximo = !abierto;
    setAbierto(proximo);
    if (proximo && onVer) onVer();
    if (proximo && onAbrir) onAbrir();
  };

  const sinLeer = avisos.filter((a) => !a.leido).length;

  /* Color del punto según el tipo de aviso. */
  const colorTipo = (tipo) => {
    if (tipo === 'pago') return 'noti-punto--pago';
    if (tipo === 'registro') return 'noti-punto--registro';
    return 'noti-punto--foro';
  };

  return (
    <div className="notificaciones" ref={contenedorRef}>
      <button
        type="button"
        className="notificaciones-btn icon-btn"
        aria-label={`Notificaciones (${sinLeer} sin leer)`}
        aria-expanded={abierto}
        aria-haspopup="true"
        onClick={abrirPanel}
      >
        <CampanaIcon />
        {sinLeer > 0 && (
          <span className="notificaciones-badge">{sinLeer > 9 ? '9+' : sinLeer}</span>
        )}
      </button>

      {abierto && (
        <div className="notificaciones-panel" role="region" aria-label="Notificaciones">
          <span className="notificaciones-titulo">Avisos</span>
          {avisos.length === 0 ? (
            <p className="notificaciones-vacio">Todo tranquilo. No hay avisos nuevos.</p>
          ) : (
            <ul className="notificaciones-lista">
              {avisos.map((a) => (
                <li key={a.id} className="notificaciones-item">
                  <span className={`noti-punto ${colorTipo(a.tipo)}`} aria-hidden="true" />
                  <span className="noti-texto">{a.texto}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default Notificaciones;
