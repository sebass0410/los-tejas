const b = require('@babel/core');
const p = require.resolve('@babel/preset-react');

function test(name, code) {
  try {
    b.parseSync(code, { presets: [p], sourceType: 'module' });
    console.log('OK   ' + name);
  } catch (e) {
    console.log('FALLO ' + name + ' -> ' + e.message.split('\n').slice(0, 3).join(' | '));
  }
}

const line16 = ' <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">';
const headSintetico = "import './x.css';\n\nconst A = () => (";
const headReal = "import './BarraDeTarjetas.css';\n\n/* == comentario == */\n\nconst PeopleIcon = () => (";

test('head sintetico + line16', headSintetico + '\n' + line16);
test('head real + line16', headReal + '\n' + line16);
test('solo arrow + line16', 'const A = () => (\n' + line16);
test('head real + line16 simple', headReal + "\n <svg viewBox=\"0 0 48 48\">");
test('head real + line16 sin width', headReal + "\n <svg viewBox=\"0 0 48 48\" aria-hidden=\"true\">");
test('head real + svg multilinea', headReal + '\n <svg\n  viewBox="0 0 48 48"\n  aria-hidden="true"\n>');
test('head real + div', headReal + '\n <div className="x">hola</div>');
