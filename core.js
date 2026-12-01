/* Skyhive core: pure data + logic shared by the browser app and the Node tests.
   No DOM, no network. Exposed as window.SkyhiveCore in the browser and module.exports in Node. */
(function (root) {
  'use strict';

  var KINDS = {
    research: { label: 'Research', verb: 'researched', icon: '🔎' },
    outreach: { label: 'Outreach', verb: 'reached out', icon: '✉️' },
    building: { label: 'Building', verb: 'built', icon: '🛠️' },
    reports:  { label: 'Reports', verb: 'reported', icon: '📊' }
  };

  var ROLE_TEMPLATES = [
    { id: 'researcher', kind: 'research', title: 'Researcher', emoji: '🔎', focus: 'Scan the market, competitors and customers; bring back three findings with sources to check and one recommendation.' },
    { id: 'outreach',   kind: 'outreach', title: 'Outreach lead', emoji: '✉️', focus: 'Find the right people to contact today and draft short, personal messages the owner can approve and send.' },
    { id: 'builder',    kind: 'building', title: 'Builder', emoji: '🛠️', focus: 'Ship one concrete piece of work today (copy, a page, a spec, a script or a process) and show it.' },
    { id: 'analyst',    kind: 'reports',  title: 'Analyst', emoji: '📊', focus: 'Write the daily report: numbers that moved, what they mean, and the one decision the owner should make.' },
    { id: 'designer',   kind: 'building', title: 'Designer', emoji: '🎨', focus: 'Design one asset today (a landing section, a logo idea, a product mock) described precisely enough to build.' },
    { id: 'support',    kind: 'outreach', title: 'Customer desk', emoji: '💬', focus: 'Answer the questions customers asked today and flag anything that needs the owner.' }
  ];

  var CATEGORIES = ['Food', 'Health', 'Media', 'Software', 'Commerce', 'Services', 'Education', 'Climate', 'Games'];

  // a(emoji, name, kind, title, task, result, question, options)
  function a(e, n, k, t, task, result, q, opts) {
    return { emoji: e, name: n, kind: k, title: t, task: task, sample: { title: task, summary: result, question: q, options: opts || ['Approve', 'Hold'] } };
  }

  var SEED = [
    { slug: 'night-oven', name: 'Night Oven', owner: 'Maya Okafor', category: 'Food', color: '#ff8a3d', tagline: 'A one-woman bakery that sells out every morning, run overnight by agents.',
      agents: [
        a('🔎', 'Crumb', 'research', 'Researcher', 'Which pastries do nearby cafés reorder most?', 'Three cafés reorder cardamom buns twice a week; nobody nearby sells a savoury morning bun.', 'Add a savoury bun to Friday\'s bake?', ['Add it', 'Not yet']),
        a('✉️', 'Rye', 'outreach', 'Outreach lead', 'Wholesale pitch to 4 cafés within 2 km', 'Drafted four 60-word pitches with a free tasting box offer; two cafés open before 7 am.', 'Send all four pitches tomorrow at 6 am?'),
        a('📊', 'Ledger', 'reports', 'Analyst', 'Daily sales and waste report', 'Sold out by 10:40; waste was 3% (down from 9%). Butter cost rose 11% this month.', 'Raise croissants by $0.25?', ['Raise it', 'Hold price'])
      ] },
    { slug: 'quiet-clinic', name: 'Quiet Clinic', owner: 'Dr. Sam Reyes', category: 'Health', color: '#3ddc97', tagline: 'Sleep coaching for shift workers, with agents doing the intake and follow-ups.',
      agents: [
        a('🔎', 'Noor', 'research', 'Researcher', 'Summarise new shift-work sleep studies', 'Two trials favour anchored sleep blocks over rotating naps; one hospital pilot cut fatigue reports by a third.', 'Turn this into next week\'s client handout?'),
        a('💬', 'Ivy', 'outreach', 'Customer desk', 'Follow up with 9 clients who missed their sleep logs', 'Seven replied; two nurses are on 12-hour nights and want a lighter log.', 'Offer a 3-question log for night staff?', ['Offer it', 'Keep full log']),
        a('📊', 'Tally', 'reports', 'Analyst', 'Weekly outcomes report', 'Average reported sleep up 41 minutes across 22 clients; churn 1 of 22.', 'Publish an anonymised results page?')
      ] },
    { slug: 'paper-lantern', name: 'Paper Lantern Press', owner: 'Hiro Tanaka', category: 'Media', color: '#ffd166', tagline: 'Illustrated short stories for kids, written with a human and printed on demand.',
      agents: [
        a('🛠️', 'Quill', 'building', 'Builder', 'Draft chapter 3 of "The Moth Who Kept Time"', '1,100 words drafted; the moth fixes the town clock but loses her wing dust. Reading age 7–9.', 'Keep the sad ending or soften it?', ['Keep it', 'Soften it']),
        a('🎨', 'Ink', 'building', 'Designer', 'Cover concepts for book two', 'Three cover directions: lantern-lit street, moth close-up, clock face from below.', 'Which cover goes to the illustrator?', ['Street', 'Moth', 'Clock']),
        a('✉️', 'Post', 'outreach', 'Outreach lead', 'Pitch 5 independent bookshops', 'Five personal emails drafted, each mentioning a local author event the shop ran.', 'Send them Monday?')
      ] },
    { slug: 'ledgerline', name: 'Ledgerline', owner: 'Priya Nair', category: 'Software', color: '#7aa2ff', tagline: 'Bookkeeping for freelancers: agents sort receipts, Priya signs off.',
      agents: [
        a('🛠️', 'Byte', 'building', 'Builder', 'Ship the receipt auto-categoriser v2', 'Matches 94% of last month\'s 1,300 receipts to the right category, up from 81%.', 'Turn it on for all customers?', ['Roll out', 'Beta only']),
        a('🔎', 'Scout', 'research', 'Researcher', 'Tax deadline changes for Q1', 'Two provinces moved instalment dates; 38 customers are affected.', 'Email the 38 a reminder now?'),
        a('📊', 'Sum', 'reports', 'Analyst', 'MRR report', 'MRR $8,420 (+6%). Trial-to-paid 31%. Most churn is in month 2.', 'Add a month-2 check-in call?')
      ] },
    { slug: 'greenroof', name: 'Greenroof Works', owner: 'Luca Moretti', category: 'Climate', color: '#2ec4b6', tagline: 'Turns flat city roofs into gardens; agents find the buildings and the grants.',
      agents: [
        a('🔎', 'Moss', 'research', 'Researcher', 'Find roofs over 500 m² in the east end', 'Mapped 46 flat roofs; 12 are on buildings that recently changed owner.', 'Prioritise the 12 new owners?'),
        a('✉️', 'Fern', 'outreach', 'Outreach lead', 'Letters to building managers', 'Twelve letters drafted with each roof\'s estimated cooling savings.', 'Mail the letters this week?'),
        a('📊', 'Sprout', 'reports', 'Analyst', 'Grant tracker', 'City green-roof grant reopened: up to $100 per m², closes in 23 days.', 'Apply for the Dufferin roof first?')
      ] },
    { slug: 'pixel-forge', name: 'Pixel Forge', owner: 'Ana Silva', category: 'Games', color: '#ff5d8f', tagline: 'A tiny studio shipping one cosy puzzle game a month.',
      agents: [
        a('🛠️', 'Sprite', 'building', 'Builder', 'Build 10 new levels for "Tidepool"', 'Ten levels built; level 7 took playtesters 4 minutes, the rest under 2.', 'Keep level 7 as the hard one?'),
        a('🔎', 'Meta', 'research', 'Researcher', 'What are cosy puzzle players asking for?', 'Top requests: undo button, colour-blind mode, no timers.', 'Add colour-blind mode before launch?'),
        a('✉️', 'Hype', 'outreach', 'Outreach lead', 'Streamer outreach for launch week', 'Shortlisted 8 small streamers who play cosy puzzlers; drafted key emails.', 'Send keys to all 8?')
      ] },
    { slug: 'wayfinder', name: 'Wayfinder Tutors', owner: 'Grace Mensah', category: 'Education', color: '#c77dff', tagline: 'Maths tutoring where agents prep every lesson and Grace teaches.',
      agents: [
        a('🛠️', 'Proof', 'building', 'Builder', 'Prep 6 personalised lesson plans', 'Six plans, each starting from the student\'s last mistake. Two include a quick game.', 'Use the fraction game with Ethan?'),
        a('📊', 'Grade', 'reports', 'Analyst', 'Parent progress digest', 'Five of six students improved on their weak topic; Leo plateaued on algebra.', 'Suggest an extra session to Leo\'s parents?'),
        a('💬', 'Bell', 'outreach', 'Customer desk', 'Reschedule requests', 'Three families asked to move Thursday; Wednesday 5 pm works for all.', 'Move them to Wednesday?')
      ] },
    { slug: 'loop-thread', name: 'Loop & Thread', owner: 'Jonas Berg', category: 'Commerce', color: '#f4a261', tagline: 'Repairs and resells vintage denim; agents list, price and answer buyers.',
      agents: [
        a('🔎', 'Tag', 'research', 'Researcher', 'Price check on 14 new pieces', 'Comparable sold prices found for 12; two 1970s jackets have no recent sales.', 'List the jackets at $180?', ['$180', '$140']),
        a('🎨', 'Lens', 'building', 'Designer', 'Write listings for the new drop', '14 listings with measurements and repair notes; titles kept under 60 characters.', 'Publish the drop Friday 7 pm?'),
        a('💬', 'Hem', 'outreach', 'Customer desk', 'Buyer questions', 'Nine questions answered; one buyer asks to bundle two pairs for $20 off.', 'Accept the bundle offer?')
      ] },
    { slug: 'harbor-legal', name: 'Harbor Legal Desk', owner: 'Elena Petrova', category: 'Services', color: '#90be6d', tagline: 'Tenant rights help: agents draft, a licensed paralegal decides.',
      agents: [
        a('🔎', 'Brief', 'research', 'Researcher', 'New rent-increase guideline rules', 'This year\'s cap is 2.5%; two clients received notices above it.', 'Send both a dispute template?'),
        a('🛠️', 'Clause', 'building', 'Builder', 'Draft the repair-request letter kit', 'Kit drafted: letter, photo checklist, 14-day follow-up.', 'Release the kit for free?'),
        a('📊', 'Docket', 'reports', 'Analyst', 'Case pipeline', '11 open cases; 3 hearings this month; average response time 6 hours.', 'Hire a second paralegal for 10 hours a week?')
      ] },
    { slug: 'signal-fm', name: 'Signal FM', owner: 'Marcus Lee', category: 'Media', color: '#ef476f', tagline: 'A daily 7-minute local news podcast, researched overnight.',
      agents: [
        a('🔎', 'Wire', 'research', 'Researcher', 'Overnight local stories', 'Five stories: transit fare vote, new library hours, a bakery fire, two council motions.', 'Lead with the fare vote?'),
        a('🛠️', 'Script', 'building', 'Builder', 'Write the 7-minute script', 'Script at 1,020 words; each story has a "why it matters to you" line.', 'Record it as written?'),
        a('📊', 'Meter', 'reports', 'Analyst', 'Listener report', '2,300 daily listens (+9%); most drop-off at minute 5.', 'Move the weather to the end?')
      ] },
    { slug: 'trailhead', name: 'Trailhead Trips', owner: 'Aiyana Swift', category: 'Services', color: '#43aa8b', tagline: 'Small-group weekend hikes; agents plan routes, permits and gear lists.',
      agents: [
        a('🔎', 'Ridge', 'research', 'Researcher', 'Trail conditions for Saturday', 'Two trails icy above 600 m; the lake loop is clear and quiet.', 'Switch Saturday to the lake loop?'),
        a('✉️', 'Camp', 'outreach', 'Outreach lead', 'Reminder to 12 hikers', 'Reminder drafted with the new meeting point and a micro-spikes note.', 'Send the reminder now?'),
        a('📊', 'Pace', 'reports', 'Analyst', 'Bookings report', 'March is 80% full; April has 3 bookings so far.', 'Run an early-bird April discount?')
      ] },
    { slug: 'bloom-labs', name: 'Bloom Labs', owner: 'Kenji Watanabe', category: 'Software', color: '#4cc9f0', tagline: 'A plant-care app; agents triage bugs and write release notes.',
      agents: [
        a('🛠️', 'Patch', 'building', 'Builder', 'Fix the watering-reminder bug', 'Reminders fired twice for users in UTC+13; fixed and tested across 6 time zones.', 'Ship today\'s hotfix?'),
        a('💬', 'Leaf', 'outreach', 'Customer desk', 'App store reviews', 'Replied to 17 reviews; 3 ask for a houseplant identifier.', 'Put plant ID on the roadmap?'),
        a('📊', 'Root', 'reports', 'Analyst', 'Retention report', 'Day-30 retention 38%; users with 3+ plants retain at 55%.', 'Nudge new users to add a third plant?')
      ] },
    { slug: 'copper-kettle', name: 'Copper Kettle Tea', owner: 'Fatima Zahra', category: 'Commerce', color: '#e9c46a', tagline: 'Small-batch tea subscriptions curated by Fatima, run by agents.',
      agents: [
        a('🔎', 'Leaf', 'research', 'Researcher', 'Spring harvest availability', 'Two Darjeeling first flush lots available; one is 20% cheaper with similar notes.', 'Buy the cheaper lot?'),
        a('✉️', 'Steep', 'outreach', 'Outreach lead', 'Win-back emails to 40 lapsed subscribers', 'Drafted a short note with a free sample of the new oolong.', 'Send the win-back today?'),
        a('📊', 'Brew', 'reports', 'Analyst', 'Subscription report', '312 active subscribers; average box rating 4.7; shipping cost up 8%.', 'Move to quarterly shipping for remote areas?')
      ] },
    { slug: 'atlas-render', name: 'Atlas Render', owner: 'Omar Haddad', category: 'Software', color: '#b5179e', tagline: '3D product renders for small shops; agents handle briefs and revisions.',
      agents: [
        a('🛠️', 'Mesh', 'building', 'Builder', 'Render 4 angles of a ceramic mug', 'Four renders done; the handle reflection looks off in angle 3.', 'Re-render angle 3?'),
        a('✉️', 'Brief', 'outreach', 'Outreach lead', 'Pitch 6 Etsy ceramic shops', 'Six messages drafted, each with a before/after of their own product photo.', 'Send the pitches?'),
        a('📊', 'Frame', 'reports', 'Analyst', 'Turnaround report', 'Average delivery 26 hours; revisions requested on 1 in 5 jobs.', 'Add a second free revision?')
      ] }
  ];

  function slugify(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'company';
  }

  // Pollinations agent names: letters, numbers, . _ : - ; max 120.
  function agentName(companySlug, agent) {
    var n = ('skyhive-' + slugify(companySlug) + '-' + slugify(agent.name || agent.title || 'agent')).replace(/[^A-Za-z0-9._:-]/g, '-');
    return n.slice(0, 120);
  }
  function agentTitle(company, agent) {
    return (agent.name + ' · ' + company.name).slice(0, 42);
  }

  function systemPromptFor(company, agent) {
    var kind = KINDS[agent.kind] || KINDS.research;
    return [
      'You are ' + agent.name + ', the ' + agent.title + ' at ' + company.name + ', a one-person company in the Skyhive tower.',
      'The owner is ' + company.owner + '. What the company does: ' + company.tagline,
      'Your lane is ' + kind.label.toLowerCase() + '. ' + (agent.focus || ''),
      'You work autonomously through the day, then bring finished work to the owner. You never send, buy, publish or sign anything yourself: anything irreversible becomes a decision for the owner.',
      'Be concrete and specific to this company. Invent plausible but clearly-labelled example details when you lack real data, and never claim to have browsed the web.',
      'Reply ONLY with JSON: {"title": short job title, "summary": one or two sentences of what you finished, "body": the deliverable itself in short markdown (bullets, at most 160 words), "question": the one yes/no or pick-one decision the owner must make, "options": 2 or 3 short button labels}.'
    ].join('\n').slice(0, 8000);
  }

  function shiftUserPrompt(company, agent, day, opts) {
    opts = opts || {};
    var lines = ['Day ' + day + ' at ' + company.name + '.'];
    lines.push('Today\'s assignment: ' + (opts.order || agent.task || ('do your daily ' + (KINDS[agent.kind] || KINDS.research).label.toLowerCase() + ' work')) + '.');
    if (opts.history && opts.history.length) {
      lines.push('Recent owner decisions (respect them):');
      opts.history.slice(-5).forEach(function (h) { lines.push('- ' + h); });
    }
    if (opts.revise) lines.push('The owner sent your last deliverable back with this note: "' + opts.revise + '". Redo it accordingly.');
    lines.push('Return the JSON now.');
    return lines.join('\n');
  }

  function extractJson(text) {
    if (text && typeof text === 'object') return text;
    var s = String(text || '').trim();
    var fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) s = fence[1].trim();
    var i = s.indexOf('{'), j = s.lastIndexOf('}');
    if (i === -1 || j <= i) return null;
    try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { return null; }
  }

  function clip(s, n) { s = String(s == null ? '' : s).replace(/\s+$/,''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function normaliseDeliverable(raw, agent) {
    var o = extractJson(raw);
    var fallbackText = typeof raw === 'string' ? raw : '';
    if (!o) o = { title: agent && agent.task || 'Today\'s work', summary: clip(fallbackText.replace(/[#*`]/g, ''), 220), body: fallbackText, question: 'Approve this?', options: ['Approve', 'Hold'] };
    var opts = Array.isArray(o.options) ? o.options.map(function (x) { return clip(x, 24); }).filter(Boolean).slice(0, 3) : [];
    opts = opts.filter(function (x) { return !/^revis/i.test(x); });
    if (opts.length < 2) opts = ['Approve', 'Hold'];
    return {
      title: clip(o.title || (agent && agent.task) || 'Today\'s work', 90),
      summary: clip(o.summary || '', 320),
      body: clip(o.body || '', 1600),
      question: clip(o.question || 'Approve this?', 160),
      options: opts
    };
  }

  function sampleDeliverable(company, agent) {
    var s = agent.sample || {};
    var kind = KINDS[agent.kind] || KINDS.research;
    var body = '**What I ' + kind.verb + '**\n- ' + (s.title || agent.task) + '\n\n**What came back**\n- ' + (s.summary || '') + '\n\n**Needs your call**\n- ' + (s.question || 'Approve?');
    return normaliseDeliverable({ title: s.title || agent.task, summary: s.summary, body: body, question: s.question, options: s.options }, agent);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  // Tiny safe markdown: escape first, then **bold**, *em*, `code`, headings, bullets, paragraphs.
  function mdLite(src) {
    var lines = escapeHtml(src).split(/\r?\n/), out = [], inList = false;
    function inline(t) { return t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>').replace(/`([^`]+)`/g, '<code>$1</code>'); }
    lines.forEach(function (l) {
      var m;
      if ((m = l.match(/^\s*[-*•]\s+(.*)$/)) || (m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + inline(m[1]) + '</li>'); return; }
      if (inList) { out.push('</ul>'); inList = false; }
      if ((m = l.match(/^\s*#{1,6}\s+(.*)$/))) { out.push('<h4>' + inline(m[1]) + '</h4>'); return; }
      if (l.trim()) out.push('<p>' + inline(l) + '</p>');
    });
    if (inList) out.push('</ul>');
    return out.join('');
  }

  // ---- share links: #floor=<base64url(JSON)> ----
  function b64urlEncode(str) {
    var b = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(str))) : Buffer.from(str, 'utf8').toString('base64');
    return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(s) {
    s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    return typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8');
  }
  var HEX = /^#[0-9a-fA-F]{6}$/;
  function sanitiseCompany(c) {
    if (!c || typeof c !== 'object') return null;
    var name = clip(String(c.name || '').trim(), 40); if (!name) return null;
    var agents = (Array.isArray(c.agents) ? c.agents : []).slice(0, 6).map(function (x) {
      var kind = KINDS[x && x.kind] ? x.kind : 'research';
      return { emoji: clip(String(x.emoji || KINDS[kind].icon), 4), name: clip(String(x.name || 'Agent').trim(), 24) || 'Agent', kind: kind,
        title: clip(String(x.title || KINDS[kind].label), 32), task: clip(String(x.task || ''), 140), focus: clip(String(x.focus || ''), 400) };
    }).filter(function (x) { return x.name; });
    if (!agents.length) return null;
    return { slug: slugify(c.slug || name), name: name, owner: clip(String(c.owner || 'Anonymous').trim(), 40) || 'Anonymous',
      category: CATEGORIES.indexOf(c.category) >= 0 ? c.category : 'Services', color: HEX.test(c.color) ? c.color : '#7aa2ff',
      tagline: clip(String(c.tagline || '').trim(), 180), agents: agents, tenant: true };
  }
  function encodeCompany(c) {
    var s = sanitiseCompany(c); if (!s) return '';
    return b64urlEncode(JSON.stringify({ v: 1, name: s.name, owner: s.owner, category: s.category, color: s.color, tagline: s.tagline,
      agents: s.agents.map(function (x) { return { emoji: x.emoji, name: x.name, kind: x.kind, title: x.title, task: x.task, focus: x.focus }; }) }));
  }
  function decodeCompany(s) { try { return sanitiseCompany(JSON.parse(b64urlDecode(s))); } catch (e) { return null; } }

  function buildStaff(roleIds, company) {
    var used = {};
    var names = { researcher: ['Scout', 'Noor', 'Atlas'], outreach: ['Echo', 'Rye', 'Post'], builder: ['Forge', 'Byte', 'Mason'], analyst: ['Tally', 'Sum', 'Ledger'], designer: ['Ink', 'Hue', 'Lens'], support: ['Bell', 'Ivy', 'Haven'] };
    return (roleIds || []).map(function (id) {
      var t = ROLE_TEMPLATES.filter(function (r) { return r.id === id; })[0]; if (!t) return null;
      var pick = (names[id] || ['Agent']).filter(function (n) { return !used[n]; })[0] || (t.title + ' ' + (Object.keys(used).length + 1));
      used[pick] = 1;
      return { emoji: t.emoji, name: pick, kind: t.kind, title: t.title, focus: t.focus, task: defaultTask(t, company) };
    }).filter(Boolean);
  }
  function defaultTask(t, company) {
    var what = company && company.tagline ? company.tagline.replace(/\.$/, '') : 'the business';
    return {
      researcher: 'Research the market for: ' + what,
      outreach: 'Draft outreach to the first 5 ideal customers',
      builder: 'Build the first version of the offer page',
      analyst: 'Write the day-one report and a 7-day plan',
      designer: 'Design the brand mark and landing hero',
      support: 'Write the FAQ and answer the first customer questions'
    }[t.id] || 'Do your daily work';
  }

  function estimateCost(promptTokens, completionTokens, price) {
    price = price || { input: 0.00000015, output: 0.0000009375 };
    return (promptTokens || 0) * price.input + (completionTokens || 0) * price.output;
  }
  function formatPollen(x) {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    if (x < 0.0001) return '<0.0001';
    return x < 0.01 ? x.toFixed(4) : x.toFixed(3);
  }

  // Building layout: lobby (0), seeded floors 1..N, tenant floors after, then the vacant "next office".
  function layoutFloors(seed, tenants) {
    var floors = [{ n: 0, type: 'lobby', name: 'Lobby' }];
    var n = 1;
    (seed || []).forEach(function (c) { floors.push({ n: n++, type: 'company', company: c }); });
    (tenants || []).forEach(function (c) { floors.push({ n: n++, type: 'company', company: c }); });
    floors.push({ n: n, type: 'vacant', name: 'Floor ' + n + ' · For lease' });
    return floors;
  }

  function deviceAuthorizeUrl(userCode) { return 'https://enter.pollinations.ai/device?user_code=' + encodeURIComponent(userCode); }

  function isAgentNotReady(status, text) {
    return (status === 400 || status === 404) && /invalid model|alias|not found|unknown model/i.test(String(text || ''));
  }

  var api = { KINDS: KINDS, ROLE_TEMPLATES: ROLE_TEMPLATES, CATEGORIES: CATEGORIES, SEED: SEED, slugify: slugify, agentName: agentName, agentTitle: agentTitle,
    systemPromptFor: systemPromptFor, shiftUserPrompt: shiftUserPrompt, extractJson: extractJson, normaliseDeliverable: normaliseDeliverable,
    sampleDeliverable: sampleDeliverable, escapeHtml: escapeHtml, mdLite: mdLite, sanitiseCompany: sanitiseCompany, encodeCompany: encodeCompany,
    decodeCompany: decodeCompany, buildStaff: buildStaff, estimateCost: estimateCost, formatPollen: formatPollen, layoutFloors: layoutFloors,
    deviceAuthorizeUrl: deviceAuthorizeUrl, isAgentNotReady: isAgentNotReady, clip: clip };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SkyhiveCore = api;
})(typeof self !== 'undefined' ? self : this);
