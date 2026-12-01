const puppeteer = require('/workspace/quests/tests/node_modules/puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
  await p.setRequestInterception(true);
  p.on('request', (r) => r.url().includes('@pollinations/ui') ? r.respond({ status: 200, contentType: 'application/javascript', body: '' }) : r.continue());
  await p.goto('http://localhost:8797/?shot=1', { waitUntil: 'networkidle0' }); await sleep(2500);
  await p.evaluate(() => { window.__skyhive.ride(9); }); await sleep(2600);
  await p.evaluate(() => { window.__skyhive.state.tower.overview(); }); await sleep(1800);
  await p.screenshot({ path: process.argv[2] || 'screenshot.png' });
  const lp = await b.newPage(); await lp.setViewport({ width: 1440, height: 900 }); await lp.goto('http://localhost:8797/?shot=1', { waitUntil: 'networkidle0' }); await sleep(2000);
  await lp.click('[data-tab=lease]'); await sleep(300); await lp.screenshot({ path: '/tmp/sh-lease2.png' });
  await b.close();
})();
