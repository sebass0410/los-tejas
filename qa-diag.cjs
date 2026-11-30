agregaste un/* Diagnóstico: por qué animationName es 'none' en el logo activo. */
const puppeteer = require('puppeteer-core');
const CHROME = 'C:\\Users\\usuario\\AppData\\Local\\ms-playwright\\chromium-1228\\chrome-win64\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle2', timeout: 60000 });
  await page.waitForSelector('.band-logo-box', { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 1500));

  const info = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('.band-logo')];
    const activo = imgs.find((i) => i.classList.contains('is-active'));
    const out = {
      hayActivo: !!activo,
      clasesActivo: activo ? activo.className : null,
      animStyle: null,
      animComputed: null,
      reglasQueMatchean: [],
    };
    if (activo) {
      const cs = getComputedStyle(activo);
      out.animComputed = cs.animationName + ' / dur=' + cs.animationDuration + ' / vis=' + cs.visibility + ' / op=' + cs.opacity;
      // Buscar en todas las hojas de estilo reglas que apliquen a este nodo
      for (const sheet of document.styleSheets) {
        let rules;
        try { rules = sheet.cssRules; } catch (e) { continue; }
        for (const rule of rules) {
          if (rule.selectorText && /band-logo--layer/.test(rule.selectorText)) {
            out.reglasQueMatchean.push({
              sel: rule.selectorText,
              anim: rule.style.animation || rule.style.animationName || '',
              matches: activo.matches(rule.selectorText),
            });
          }
        }
      }
    }
    return out;
  });

  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})().catch((e) => { console.error('FALLO:', e.message); process.exit(1); });
