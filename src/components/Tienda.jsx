import { useState } from 'react';
import './Tienda.css';

/* ============================================================
   Tienda — sección que se abre al pulsar la tarjeta "Tienda"
   de la barra de accesos (BarraDeTarjetas).
   ------------------------------------------------------------
   Merch de la banda en tarjetas: remeras, parches, discos, etc.
   Cada producto tiene un botón "Agregar" que lo suma al carrito
   que vive en App (el mismo que muestra el badge del ícono 🛒
   de la barra superior). El botón del carrito también abre
   este panel.
   ============================================================ */

/* ===== CATÁLOGO =====
   Los productos, precios (COP) y stock por variante viven en
   src/datos/catalogo.js (espejo del catálogo canónico del servidor).
   Aquí solo se importan. Para cambiar precios, stock o talles, editar
   ese archivo y su gemelo api/_lib/catalogo.js. */
import {
  PREVENTA,
  PRODUCTOS,
  formatearPrecio,
  stockTotal,
  buscarVariante,
} from '../datos/catalogo';

/* Se reexportan para quien ya importaba PREVENTA/PRODUCTOS desde aquí. */
export { PREVENTA, PRODUCTOS };

function Tienda({ onClose, carrito, agregarAlCarrito }) {
  /* Talle elegido por producto (solo para los que tienen talles).
     clave = id del producto, valor = talle elegido. Se preselecciona el
     primer talle CON stock; si todos están agotados se deja vacío (null)
     para que el botón muestre "Agotado" y no se venda algo inexistente. */
  const [talles, setTalles] = useState(() => {
    const inicial = {};
    PRODUCTOS.forEach((p) => {
      if (p.talles && p.talles.length) {
        const conStock = p.talles.find((t) =>
          p.variantes.some((v) => v.talle === t && v.stock > 0)
        );
        inicial[p.id] = conStock || null;
      }
    });
    return inicial;
  });

  /* Carrito abierto dentro del panel: lista de lo agregado + total */
  const [carritoAbierto, setCarritoAbierto] = useState(false);

  const elegirTalle = (id, talle) => {
    setTalles((prev) => ({ ...prev, [id]: talle }));
  };

  const unidades = carrito.reduce((total, item) => total + item.cantidad, 0);
  const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  return (
    <section
      id="tienda"
      className="tienda-panel"
      aria-labelledby="tienda-titulo"
      role="dialog"
      aria-modal="false"
    >
      {/* Cabecera con título punk y botón para volver a la home */}
      <div className="tienda-cabecera">
        <h2 id="tienda-titulo" className="tienda-titulo">
          Tienda
        </h2>
        <button type="button" className="tienda-cerrar" onClick={onClose}>
          ✕ Volver
        </button>
      </div>

      <p className="tienda-sub">
        Merch hecho a mano en el barrio. Tocá “Agregar” y lo mandamos directo al carrito 🛒
      </p>

      {/* Aviso general de preventa: se ve al abrir el panel */}
      {PREVENTA && (
        <p className="tienda-preventa-aviso">
          🔥 Todo el merch está en PREVENTA: reservá el tuyo y te avisamos en cuanto esté listo
          para entregar. El pago se coordina al confirmar la reserva.
        </p>
      )}

      {/* Barrita del carrito dentro del panel: cuántas unidades + ver detalle */}
      <div className="tienda-carrito-barra">
        <span>
          🛒 {unidades} {unidades === 1 ? 'artículo' : 'artículos'} · {formatearPrecio(total)}
        </span>
        <button
          type="button"
          className="tienda-carrito-toggle"
          onClick={() => setCarritoAbierto((v) => !v)}
          aria-expanded={carritoAbierto}
        >
          {carritoAbierto ? 'Ocultar' : 'Ver carrito'}
        </button>
      </div>

      {/* Detalle del carrito (solo si hay algo y está abierto) */}
      {carritoAbierto && (
        <div className="tienda-carrito" aria-label="Contenido del carrito">
          {carrito.length === 0 ? (
            <p className="tienda-carrito-vacio">
              El carrito está vacío. Agregá algo de merch 🤘
            </p>
          ) : (
            <>
              <ul className="tienda-carrito-lista">
                {carrito.map((item) => (
                  <li key={item.varianteId || `${item.id}-${item.talle || 'u'}`}>
                    <span className="tienda-carrito-nombre">
                      {item.cantidad}× {item.nombre}
                      {item.talle ? ` (talle ${item.talle})` : ''}
                    </span>
                    <span className="tienda-carrito-precio">
                      {formatearPrecio(item.precio * item.cantidad)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="tienda-carrito-total">
                Total: <strong>{formatearPrecio(total)}</strong>
              </p>
              {carrito.some((item) => item.preventa) && (
                <p className="tienda-carrito-preventa">
                  ⚠ Pedido de preventa: se paga al confirmar la entrega.
                </p>
              )}
              <button type="button" className="tienda-comprar" onClick={onClose}>
                {carrito.some((item) => item.preventa)
                  ? 'Confirmar reserva (¡pronto!)'
                  : 'Finalizar compra (¡pronto!)'}
              </button>
            </>
          )}
        </div>
      )}

      {/* Grilla de productos */}
      <div className="tienda-grilla">
        {PRODUCTOS.map(({ id, nombre, precio, imagen, talles: tallesProducto, variantes, preventa }) => {
          /* En preventa se puede reservar aunque el stock sea 0: justamente
             se produce después. Solo se bloquea cuando se agotó la venta normal. */
          const enPreventa = Boolean(PREVENTA || preventa);
          /* En venta normal, un producto sin stock no se puede pedir. En
             preventa solo se bloquea SI YA SE AGOTÓ LA PREVENTA (stock 0),
             para no vender unidades que no existen en el inventario. */
          const agotado = stockTotal({ variantes }) === 0 && !enPreventa;
          /* Disponibilidad del talle elegido (el carrito descuenta por variante). */
          const talleElegido = tallesProducto && tallesProducto.length ? talles[id] : null;
          const varianteElegida = talleElegido
            ? buscarVariante({ variantes }, `${id}-${talleElegido}`)
            : variantes.find((v) => !v.talle);
          /* Exige talle elegido y con stock disponible (el mismo criterio que
             usa el servidor al reservar). Evita que el botón venda un talle
             agotado: el backend lo rechazaría con 409. */
          const sinTalleDisponible = Boolean(
            !varianteElegida || !(varianteElegida.stock > 0)
          );
          return (
            <article key={id} className={agotado ? 'tienda-card tienda-card--agotado' : 'tienda-card'}>
              <img className="tienda-card-img" src={imagen} alt={nombre} loading="lazy" />

              {/* Sello de preventa: cinta roja en la esquina de la tarjeta */}
              {enPreventa && <span className="tienda-preventa">Preventa</span>}

              <h3 className="tienda-card-nombre">{nombre}</h3>

              {/* Selector de talle (solo productos con talles) */}
              {tallesProducto && tallesProducto.length > 0 && (
                <div className="tienda-talles" role="group" aria-label={`Talle de ${nombre}`}>
                  {tallesProducto.map((t) => {
                    const v = buscarVariante({ variantes }, `${id}-${t}`);
                    /* En preventa el talle se marca agotado solo si no queda
                       inventario (ya se vendió la preventa de ese talle). */
                    const sinStock = !(v?.stock > 0);
                    return (
                      <button
                        key={t}
                        type="button"
                        className={[
                          'tienda-talle',
                          talles[id] === t ? 'tienda-talle--activo' : '',
                          sinStock ? 'tienda-talle--agotado' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => elegirTalle(id, t)}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="tienda-card-precio">{formatearPrecio(precio)}</p>

              <button
                type="button"
                className={enPreventa ? 'tienda-agregar tienda-agregar--preventa' : 'tienda-agregar'}
                disabled={agotado || sinTalleDisponible}
                onClick={() =>
                  agregarAlCarrito({
                    id,
                    nombre,
                    precio,
                    varianteId: `${id}-${talleElegido || 'u'}`,
                    talle: talleElegido || undefined,
                    preventa: enPreventa,
                  })
                }
              >
                {agotado || sinTalleDisponible
                  ? 'Agotado'
                  : enPreventa
                  ? 'Reservar'
                  : 'Agregar al carrito'}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default Tienda;
