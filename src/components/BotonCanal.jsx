import './BotonCanal.css';

/* ============================================================
   BotonCanal — botón flotante redondo "Síguenos en WhatsApp".
   ------------------------------------------------------------

   Vive SIEMPRE visible en la esquina inferior izquierda de la
   página (fuera de todos los paneles), como los botones de
   chat de las tiendas. Al pulsarlo abre el canal oficial de
   la banda en WhatsApp en una pestaña nueva.

   Estilo: círculo verde WhatsApp con la burbuja, anillo rojo
   diablo que late y etiqueta "Síguenos" que aparece al hover.
   ============================================================ */

/* ✏️ EDITA AQUÍ el enlace del canal si cambia. */
const CANAL_WHATSAPP = 'https://whatsapp.com/channel/0029Vb9CJ2QHVvTVgPnhNC1J';

function BotonCanal() {
  return (
    <a
      className="boton-canal"
      href={CANAL_WHATSAPP}
      target="_blank"
      rel="noreferrer noopener"
      aria-label="Síguenos en nuestro canal de WhatsApp"
      title="Síguenos en WhatsApp"
    >
      {/* Imagen del canal (Canalwhatsapp.png en public/), girando
          en espiral: aparece y desaparece con remolino. */}
      <img
        className="boton-canal__imagen"
        src={`${process.env.PUBLIC_URL}/Canalwhatsapp.png`}
        alt=""
        aria-hidden="true"
      />

      {/* Etiqueta que aparece al pasar el mouse (oculta en móvil). */}
      <span className="boton-canal__etiqueta">Síguenos</span>

      {/* Anillo de pulsación (decorativo). */}
      <span className="boton-canal__anillo" aria-hidden="true" />
    </a>
  );
}

export default BotonCanal;
