// Regenerates icons/icon.svg from Sky's character drawing: node icons/make-icon.js
global.window = { Game: {} };
require('../js/sky.js');
const s = window.Game.Sky.svg({ expr: 'happy', view: 'bust', outfit: {} });
const inner = s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#FF9DBB"/></linearGradient></defs><rect width="512" height="512" fill="url(#bg)"/><g transform="translate(256,40) scale(2.55) translate(-120,0)">${inner}</g></svg>`;
require('fs').writeFileSync(__dirname + '/icon.svg', icon);
