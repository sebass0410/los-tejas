/* QA temporal: verifica que el logo rotativo cambia 1→2→3→4→5→1 y que la
   animación de entrada se re-ejecuta en cada cambio (no solo la primera vez).
   Usa el chromium ya instalado en la máquina. */
const puppeteer = require('puppeteer-core');

const CHROME = 'C:\\Users\\usuario\\AppData\\Local\\ms-playwright\\chromium-1228\\chrome-win64\\chrome.exe';
const URL = 'http://localhost:3000';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.waitForSelector('.band-logo-box', { timeout: 20000 });

  // Helper: lee qué logo está activo y si su animación está corriendo.
  const readState = () =>
    page.evaluate(() => {
      const box = document.querySelector('.band-logo-box');
      const activo = [...document.querySelectorAll('.band-logo')].find((i) =>
        i.classList.contains('is-active')
      );
      const cs = activo ? getComputedStyle(activo) : null;
      return {
        dataActivo: box ? box.dataset.activo : null,
        activoSrc: activo ? activo.src.split('/').pop() : null,
        animationName: cs ? cs.animationName : null,
        animationCount: activo
          ? activo.getAnimations().filter((a) => a.constructor.name === 'CSSAnimation' && a.playState === 'running').length
          : 0,
        totalImgs: document.querySelectorAll('.band-logo').length,
      };
    });

  const samples = [];
  // Muestrea cada 600 ms durante ~16 s: cubre 3 cambios de logo (cada 5 s).
  for (let i = 0; i < 28; i++) {
    const s = await readState();
    samples.push({ t: (i * 0.6).toFixed(1), ...s });
    await new Promise((r) => setTimeout(r, 600));
  }

  // Secuencia de logos vistos (dedup por cambios consecutivos).
  const secuencia = [];
  for (const s of samples) {
    if (s.activoSrc && secuencia[secuencia.length - 1] !== s.activoSrc) {
      secuencia.push(s.activoSrc);
    }
  }

  // ¿Se vio la animación corriendo tras algún cambio de logo?
  let animacionesTrasCambio = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].activoSrc !== samples[i - 1].activoSrc && samples[i].animationCount > 0) {
      animacionesTrasCambio++;
    }
  }

  console.log(JSON.stringify({
    totalImgs: samples[0].totalImgs,
    secuencia,
    cambiosDeLogo: secuencia.length - 1,
    animacionesCorriendoTrasCambio: animacionesTrasCambio,
    animationNames: [...new Set(samples.map((s) => s.animationName).filter(Boolean))],
    erroresConsola: errors.slice(0, 6),
    muestra: samples.filter((s) => s.animationCount > 0).slice(0, 5),
  }, null, 2));

  await browser.close();
})().catch((e) => {
  console.error('FALLO:', e.message);
  process.exit(1);
});
