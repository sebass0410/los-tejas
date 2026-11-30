const b = require('@babel/core');
const p = require.resolve('babel-preset-react-app');
const fs = require('fs');
const files = fs.readdirSync('src', { recursive: true }).filter(f => /\.(jsx|js)$/.test(f));
for (const f of files) {
  try {
    b.transformSync(fs.readFileSync('src/' + f, 'utf8'), { filename: f, presets: [p] });
    console.log('OK   ' + f);
  } catch (e) {
    console.log('FALLO ' + f + ' -> ' + e.message.split('\n')[0]);
  }
}
