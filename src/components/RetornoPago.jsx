/* ============================================================
   RetornoPago — pantalla tras volver de Mercado Pago
   ------------------------------------------------------------
   Se muestra cuando la URL trae `?pago=...&orden=TEJ-...`.
   NUNCA confía en el parámetro `pago` de la URL: consulta el estado
   REAL de la orden en el servidor y muestra eso.

   No altera el diseño del resto: es un cartel flotante con el mismo
   lenguaje visual de la tienda, sobre cualquier sección abierta.
   ============================================================ */

import { useEffect, useState } from 'react';
import { consultarOrden } from '../datos/api';
import './RetornoPago.css';

const TEXTOS = {
  pagada: {
    icono: '✅',
    titulo: 'Pago confirmado',
    detalle: 'Gracias, tu pedido quedó registrado. Te escribimos al correo.',
  },
  pendiente: {
    icono: '⏳',
    titulo: 'Pago pendiente',
    detalle: 'El pago se está procesando. Te avisaremos cuando se confirme.',
  },
  expirada: {
    icono: '⌛',
    titulo: 'Reserva expirada',
    detalle: 'El tiempo de la reserva terminó. Vuelve a armar el carrito.',
  },
  cancelada: {
    icono: '✖',
    titulo: 'Pago cancelado',
    detalle: 'No se completó el pago. Puedes intentarlo de nuevo.',
  },
};

function RetornoPago() {
  const [estado, setEstado] = useState('consultando');
  const [codigo, setCodigo] = useState('');
  const [cerrado, setCerrado] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orden = params.get('orden');
    if (!orden) return;
    setCodigo(orden);

    consultarOrden(orden)
      .then((r) => setEstado(r?.orden?.estado || 'pendiente'))
      .catch(() => setEstado('error'));

    /* Limpia la query para que al recargar no se repita el cartel. */
    const limpia = `${window.location.pathname}`;
    window.history.replaceState({}, '', limpia);
  }, []);

  if (!codigo || cerrado) return null;

  const info =
    estado === 'consultando'
      ? { icono: '⏳', titulo: 'Verificando el pago…', detalle: 'Un momento.' }
      : estado === 'error'
      ? { icono: '⚠', titulo: 'No pudimos verificar el pago', detalle: 'Revisa tu correo o escríbenos.' }
      : TEXTOS[estado] || {
          icono: '⏳',
          titulo: 'Estado desconocido',
          detalle: `Estado actual: ${estado}`,
        };

  return (
    <div className="retorno-pago" role="status" aria-live="polite">
      <span className="retorno-pago__icono" aria-hidden="true">
        {info.icono}
      </span>
      <div className="retorno-pago__texto">
        <p className="retorno-pago__titulo">{info.titulo}</p>
        <p className="retorno-pago__detalle">{info.detalle}</p>
        <p className="retorno-pago__codigo">Orden: {codigo}</p>
      </div>
      <button
        type="button"
        className="retorno-pago__cerrar"
        aria-label="Cerrar aviso"
        onClick={() => setCerrado(true)}
      >
        ✕
      </button>
    </div>
  );
}

export default RetornoPago;
