/* ============================================================
   server.js — servidor Express para servir el build de producción
   de Create React App (carpeta /build).

   Uso:
     1. Compilar primero:  npm run build
     2. Levantar:          node server.js
     3. Abrir en el navegador: http://localhost:3000

   Sirve los archivos estáticos de /build y, para cualquier otra
   ruta (SPA), devuelve index.html para que React Router funcione.
   ============================================================ */

const express = require('express');
const path = require('path');

const app = express();
const PUERTO = process.env.PORT || 3000;
const CARPETA_BUILD = path.join(__dirname, 'build');

/* Archivos estáticos del build (js, css, imágenes, etc.) */
app.use(express.static(CARPETA_BUILD));

/* Cualquier ruta que no sea un archivo devuelve index.html (SPA) */
app.get('*', (req, res) => {
  res.sendFile(path.join(CARPETA_BUILD, 'index.html'));
});

app.listen(PUERTO, () => {
  console.log(`🎸 Los Tejas Punk sirviéndose en http://localhost:${PUERTO}`);
});
