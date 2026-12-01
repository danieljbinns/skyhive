// End-to-end check with every Pollinations call stubbed (no pollen spent).
const puppeteer = require('/workspace/quests/tests/node_modules/puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:8797/';
const OUT = process.env.OUT || '/tmp/sh';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], calls = [];
  async function newPage(vp, key) {
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.setViewport(vp);
    if (key) await page.evaluateOnNewDocument(() => { if (location.port === '8797') sessionStorage.setItem('sh_pollen_key', 'sk_test_fake'); });
    await page.setRequestInterception(true);
    let pollCount = 0;
    page.on('request', (req) => {
      const u = req.url(), m = req.method();
      if (m === 'OPTIONS' && /pollinations\.ai/.test(u)) return req.respond({ status: 204, headers: H });
      if (u.includes('@pollinations/ui')) return req.respond({ status: 200, contentType: 'application/javascript', body: '' });
      if (u.endsWith('/v1/chat/completions')) {
        const b = JSON.parse(req.postData()); calls.push('chat:' + b.model);
        if (/building manager/.test(b.messages[0].content)) return req.respond({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify({ choices: [{ message: { content: 'Approved! Floor 15 is yours; start by having Scout map the top 10 pottery buyers.' } }] }) });
        if (b.model.startsWith('community/') && calls.filter((c) => c === 'chat:' + b.model).length === 1) return req.respond({ status: 400, headers: H, contentType: 'application/json', body: '{"error":"Invalid model or alias"}' });
        const user = b.messages[b.messages.length - 1].content;
        const o = { title: /Order|Lisbon/.test(user) ? 'Lisbon pricing scan' : 'Live work for ' + b.model, summary: 'Finished a concrete piece of work. ' + (/sent your last deliverable back/.test(user) ? 'Revised as asked.' : ''), body: '**Done**\n- point one\n- point two <script>x</script>', question: 'Ship it?', options: ['Ship', 'Hold'] };
        return req.respond({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(o) + '\n```' } }], usage: { prompt_tokens: 400, completion_tokens: 250 } }) });
      }
      if (u.endsWith('/api/device/code')) { calls.push('device:' + req.postData()); return req.respond({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify({ device_code: 'dc1', user_code: 'TEST-CODE', verification_uri_complete: 'https://enter.pollinations.ai/device?user_code=TEST-CODE', expires_in: 600, interval: 1 }) }); }
      if (u.endsWith('/api/device/token')) { pollCount++; return req.respond({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify(pollCount < 2 ? { error: 'authorization_pending' } : { access_token: 'sk_device_fake', token_type: 'bearer' }) }); }
      if (u.endsWith('/account/agents') && m === 'POST') { const b = JSON.parse(req.postData()); calls.push('agent:' + b.name + ':' + b.type + ':' + b.visibility); return req.respond({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify({ id: 'id-' + b.name, name: b.name, model: 'community/tester/' + b.name, title: b.title, type: 'prompt_agent' }) }); }
      if (/pollinations\.ai/.test(u)) { calls.push('UNSTUBBED ' + m + ' ' + u); return req.respond({ status: 500, headers: H, body: 'blocked in test' }); }
      req.continue();
    });
    return page;
  }

  // ---- desktop ----
  const page = await newPage({ width: 1440, height: 900 }, true);
  await page.goto(BASE + '?shot=1', { waitUntil: 'networkidle0' });
  await sleep(3500);
  console.log('3d:', await page.evaluate(() => !!window.__skyhive.state.tower), '| floors:', await page.evaluate(() => window.__skyhive.state.floors.length));
  await page.screenshot({ path: OUT + '-overview.png' });
  await page.evaluate(() => window.__skyhive.ride(6)); await sleep(2500);
  console.log('indicator:', await page.$eval('#ind-floor', (e) => e.textContent), await page.$eval('#ind-name', (e) => e.textContent));
  await page.screenshot({ path: OUT + '-ride.png' });
  // directory search
  await page.click('[data-tab=directory]'); await page.type('#dir-search', 'bakery');
  console.log('dir search bakery:', await page.$$eval('.dir-item .dir-name', (els) => els.map((e) => e.textContent)));
  await page.$eval('#dir-search', (e) => { e.value = ''; e.dispatchEvent(new Event('input')); });
  await page.screenshot({ path: OUT + '-directory.png' });
  // office + sample shift
  await page.evaluate(() => window.__skyhive.openOffice(1)); await sleep(1500);
  await page.click('#demo-shift'); await sleep(4500);
  console.log('inbox after sample:', await page.$eval('#inbox-count', (e) => e.textContent));
  await page.screenshot({ path: OUT + '-office.png' });
  // decide one
  await page.click('.job .job-actions .btn-gold'); await sleep(300);
  console.log('decided:', await page.$eval('#shipped-count', (e) => e.textContent));
  // live shift (stubbed)
  await page.click('#run-shift'); await sleep(15500);
  console.log('inbox after live:', await page.$eval('#inbox-count', (e) => e.textContent), '| cost:', await page.$eval('#shift-cost', (e) => e.textContent));
  console.log('xss safe:', await page.evaluate(() => !document.querySelector('.job .body script')));
  // order
  await page.type('#order-text', 'research pricing in Lisbon'); await page.click('#order-form .btn'); await sleep(1500);
  console.log('order landed:', await page.evaluate(() => [...document.querySelectorAll('.job-title')].some((e) => /Lisbon/.test(e.textContent))));
  await page.click('#office-close'); await sleep(1200);
  // lease
  await page.click('[data-tab=lease]');
  await page.type('[name=name]', 'Moonlight Pottery'); await page.type('[name=owner]', 'Daniel'); await page.type('[name=tagline]', 'Hand-thrown mugs sold online, made to order.');
  await page.screenshot({ path: OUT + '-lease.png' });
  await page.click('#lease-form button[type=submit]'); await sleep(3500);
  console.log('tenant floor:', await page.evaluate(() => { const s = window.__skyhive.state; return s.floors.filter((f) => f.company && f.company.tenant).map((f) => f.n + ':' + f.company.name).join(',') + ' vacant=' + s.floors[s.floors.length - 1].n; }), '| office open:', await page.$eval('#office', (e) => !e.hidden));
  // hire real agents (device flow stubbed)
  await page.click('#hire-agents'); await sleep(4000);
  console.log('agent models:', await page.evaluate(() => window.__skyhive.state.tenants[0].agents.map((a) => a.model).join(',')));
  await page.click('#run-shift'); await sleep(15500);
  console.log('feed fallback note:', await page.evaluate(() => [...document.querySelectorAll('#feed li')].some((e) => /still deploying/.test(e.textContent))));
  await page.screenshot({ path: OUT + '-tenant.png' });
  const share = await page.evaluate(() => window.SkyhiveCore.encodeCompany(window.__skyhive.state.tenants[0]));
  await page.close();

  // ---- mobile, visiting a shared floor, no key ----
  const mp = await newPage({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, false);
  await mp.goto(BASE + '?shot=1#floor=' + share, { waitUntil: 'networkidle0' }); await sleep(4000);
  console.log('mobile visiting:', await mp.$eval('#ind-name', (e) => e.textContent));
  await mp.screenshot({ path: OUT + '-mobile.png' });
  await mp.evaluate(() => window.__skyhive.openOffice(window.__skyhive.state.current)); await sleep(1500);
  await mp.click('#demo-shift'); await sleep(3500);
  await mp.screenshot({ path: OUT + '-mobile-office.png' });
  await mp.click('#run-shift'); await sleep(500);
  console.log('no-key toast:', await mp.$eval('#toast', (e) => e.textContent));
  await mp.close();

  console.log('calls:', JSON.stringify(calls.reduce((m, c) => { const k = c.replace(/skyhive-[^:]+/, 'skyhive-*'); m[k] = (m[k] || 0) + 1; return m; }, {})));
  console.log('errors:', errors.filter((e) => !/favicon/.test(e)).slice(0, 15));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
