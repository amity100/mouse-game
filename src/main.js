import { App } from './app.js';
const app = new App();
window.__app = app;
app.start().catch((e) => { console.error(e); const b = document.getElementById('bootsub'); if (b) { b.textContent = 'ERROR: ' + e.message; b.style.visibility = 'visible'; } });
