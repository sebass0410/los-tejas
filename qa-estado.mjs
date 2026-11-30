export default async function run(page, ui) {
  // Interceptar el estado interno del iframe de YouTube:
  // ¿el player ya cargó? ¿está en ENDED / PLAYING / ERROR?
  const snap0 = await ui.snapshot();
  const entrar = snap0.match(/@(e\d+) button [^\n]*Entrar/i)?.[1];
  if (entrar) await ui.click(entrar);
  await page.waitForTimeout(400);

  const snap1 = await ui.snapshot();
  const musica = snap1.match(/@(e\d+) [^\n]*M[uú]sica[^\n]*/i)?.[1];
  await ui.click(musica);
  await page.waitForFunction(() => document.querySelector('.musica-cancion-btn'), null, { timeout: 5000 }).catch(() => { });
  await page.waitForTimeout(800);

  const snap2 = await ui.snapshot();
  const play1 = snap2.match(/@(e\d+) button [^\n]*Reproducir Desmembrado/i)?.[1];
  await ui.click(play1);
  await page.waitForTimeout(6000);

  // Preguntarle al iframe su estado via postMessage
  const estado = await page.evaluate(() => new Promise((res) => {
    const f = document.querySelector('.mini-player iframe');
    if (!f) return res({ error: 'no iframe' });
    let respuesta = null;
    const listener = (e) => {
      if (!e.origin.includes('youtube.com')) return;
      try {
        const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (d.event === 'initialDelivery' || d.event === 'infoDelivery') respuesta = d;
      } catch (err) { /* ignorar */ }
    };
    window.addEventListener('message', listener);
    // listenerCommand pide el estado del player
    f.contentWindow.postMessage(JSON.stringify({
      event: 'listening', id: 'qa', channel: 'widget',
    }), '*');
    setTimeout(() => {
      window.removeEventListener('message', listener);
      res({
        respuesta: respuesta ? 'recibida' : 'no llegó',
        info: respuesta?.info ? {
          state: respuesta.info.playerState,
          tiempo: respuesta.info.currentTime,
          duracion: respuesta.info.duration,
          mute: respuesta.info.muted,
          error: respuesta.info.error,
        } : null,
      });
    }, 3000);
  }));

  return estado;
}
