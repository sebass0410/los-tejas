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

/* Listado de productos. precio en pesos (número). stock: cuántas
   unidades quedan. Para actualizar el catálogo basta editar este array. */
/* Todas las imágenes viven en public/tienda/ (ruta desde /tienda/...).
   Para sumar productos: agregar una entrada acá + soltar la imagen en esa carpeta. */
export const PRODUCTOS = [
  {
    id: 'p1',
    nombre: 'Camiseta "Chica Ruda"',
    precio: 4500,
    stock: 12,
    imagen: '/tienda/Camiseta-hombre-chicaruda.png',
    talles: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'p2',
    nombre: 'Camiseta "Los Tejas"',
    precio: 4500,
    stock: 10,
    imagen: '/tienda/Camiseta-hombre-lostejas.png',
    talles: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'p3',
    nombre: 'Camiseta "Vomitron"',
    precio: 4500,
    stock: 8,
    imagen: '/tienda/Camiseta-hombre-vomitron.png',
    talles: ['S', 'M', 'L', 'XL'],
  },
  {
    id: 'p4',
    nombre: 'Crop top "Chica Ruda"',
    precio: 3800,
    stock: 6,
    imagen: '/tienda/Croptop-chicaruda.png',
    talles: ['S', 'M', 'L'],
  },
  {
    id: 'p5',
    nombre: 'Crop top "Los Tejas"',
    precio: 3800,
    stock: 6,
    imagen: '/tienda/Croptop-lostejas.png',
    talles: ['S', 'M', 'L'],
  },
  {
    id: 'p6',
    nombre: 'Crop top "Vomitron"',
    precio: 3800,
    stock: 5,
    imagen: '/tienda/Croptop-vomitron.png',
    talles: ['S', 'M', 'L'],
  },
  {
    id: 'p7',
    nombre: 'Pin "Los Tejas Punk"',
    precio: 600,
    stock: 30,
    imagen: '/tienda/Pin-lostejaspunk1.png',
  },
  {
    id: 'p8',
    nombre: 'Pin "Perro Sucio"',
    precio: 600,
    stock: 25,
    imagen: '/tienda/Pin-perrosucio2.png',
  },
];

/* Formatea el precio: 4500 -> "$4.500" */
function formatearPrecio(n) {
  return `$${n.toLocaleString('es-AR')}`;
}

function Tienda({ onClose, carrito, agregarAlCarrito }) {
  /* Talle elegido por producto (solo para los que tienen talles).
     clave = id del producto, valor = talle ('M' por defecto). */
  const [talles, setTalles] = useState(() => {
    const inicial = {};
    PRODUCTOS.forEach((p) => {
      if (p.talles) inicial[p.id] = p.talles[0];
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
                  <li key={`${item.id}-${item.talle || 'u'}`}>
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
              <button type="button" className="tienda-comprar" onClick={onClose}>
                Finalizar compra (¡pronto!)
              </button>
            </>
          )}
        </div>
      )}

      {/* Grilla de productos */}
      <div className="tienda-grilla">
        {PRODUCTOS.map(({ id, nombre, precio, stock, imagen, talles: tallesProducto }) => {
          const agotado = stock === 0;
          return (
            <article key={id} className={agotado ? 'tienda-card tienda-card--agotado' : 'tienda-card'}>
              <img className="tienda-card-img" src={imagen} alt={nombre} loading="lazy" />
              <h3 className="tienda-card-nombre">{nombre}</h3>

              {/* Selector de talle (solo productos con talles) */}
              {tallesProducto && (
                <div className="tienda-talles" role="group" aria-label={`Talle de ${nombre}`}>
                  {tallesProducto.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={[
                        'tienda-talle',
                        talles[id] === t ? 'tienda-talle--activo' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => elegirTalle(id, t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}

              <p className="tienda-card-precio">{formatearPrecio(precio)}</p>

              <button
                type="button"
                className="tienda-agregar"
                disabled={agotado}
                onClick={() => agregarAlCarrito({ id, nombre, precio, talle: tallesProducto ? talles[id] : undefined })}
              >
                {agotado ? 'Agotado' : 'Agregar al carrito'}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default Tienda;
