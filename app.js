(() => {
  const STAGES = [
    {
      rx: 13, ry: -16, rz: -1, tz: 0,
      hud: 'WF-01 // AI SUPPORT TRIAGE',
      file: '01-ai-support-inbox-triage.json',
      nodes: [
        { role: 'TRIGGER', title: 'Webhook POST', cls: 'active' },
        { role: 'GUARD', title: 'Schema Check (400)', cls: 'guard' },
        { role: 'AI JSON', title: 'Gemini Triage', cls: 'active' },
        { role: 'SAFETY', title: 'Gmail Draft', cls: 'active' },
        { role: 'ESCALATE', title: 'Slack VIP Ping', cls: 'guard' },
        { role: 'RESPONSE', title: '200 / 502 Code', cls: 'active' }
      ],
      payload: `HTTP 200 OK\n{\n  "status": "triaged",\n  "category": "Shipping",\n  "urgency": "high",\n  "sentiment": "negative",\n  "draftCreated": true\n}`
    },
    {
      rx: 8, ry: -24, rz: 1, tz: 14,
      hud: 'WF-02 // OVERDUE INVOICE CHASER',
      file: '02-unpaid-invoice-chaser.json',
      nodes: [
        { role: 'SCHEDULE', title: 'Daily 09:00 UTC', cls: 'active' },
        { role: 'DATA', title: 'Read Invoices Sheet', cls: 'active' },
        { role: 'CODE', title: '3/7/14d Buckets', cls: 'guard' },
        { role: 'AI JSON', title: 'Tone-Matched Draft', cls: 'active' },
        { role: 'SAFETY', title: 'Save Gmail Draft', cls: 'active' },
        { role: 'LOG', title: 'Update Stage Col', cls: 'active' }
      ],
      payload: `OVERDUE RUN SUMMARY\n• INV-1001 (4d)  -> Stage 1: warm-gentle-nudge\n• INV-1002 (10d) -> Stage 2: direct-follow-up\n• INV-1003 (21d) -> Stage 3: firm-final-notice\n• INV-1004       -> SKIPPED (Paid)`
    },
    {
      rx: -8, ry: 20, rz: -1, tz: 12,
      hud: 'WF-03 // SMART REVIEW SAFETY GUARD',
      file: '03-post-delivery-review-collector.json',
      nodes: [
        { role: 'TRIGGER', title: 'Order Delivered', cls: 'active' },
        { role: 'LOOKUP', title: 'Check Open Tickets', cls: 'guard' },
        { role: 'SAFETY', title: 'Review Guard IF', cls: 'guard' },
        { role: 'HAPPY', title: 'Draft Review Invite', cls: 'active' },
        { role: 'BLOCKED', title: 'Private Care Slack', cls: 'guard' },
        { role: 'RESPONSE', title: 'HTTP 200 JSON', cls: 'active' }
      ],
      payload: `ORDER ORD-8841 (maya@example.com)\n{\n  "reviewRequested": false,\n  "suppressedForCare": true,\n  "reason": "Open negative shipping ticket -> routed to #customer-care"\n}`
    },
    {
      rx: 14, ry: 16, rz: 0, tz: 18,
      hud: 'WF-04 // STRIPE CHURN RESCUE',
      file: '04-failed-payment-churn-rescue.json',
      nodes: [
        { role: 'STRIPE', title: 'payment_failed Hook', cls: 'active' },
        { role: 'GUARD', title: 'Normalize + 400', cls: 'guard' },
        { role: 'AI JSON', title: 'Empathetic Rescue', cls: 'active' },
        { role: 'SAFETY', title: 'Gmail Draft', cls: 'active' },
        { role: 'ROUTER', title: 'VIP >= $250?', cls: 'guard' },
        { role: 'ALERT', title: '#revenue-rescue', cls: 'active' }
      ],
      payload: `VIP RESCUE QUEUED ($499.00 USD)\n{\n  "status": "rescue_queued",\n  "invoiceId": "in_1Qx999VIP",\n  "highValueAlerted": true\n}`
    },
    {
      rx: 10, ry: -12, rz: 0, tz: 10,
      hud: 'WF-05 // DAILY EXECUTIVE MORNING BRIEF',
      file: '05-daily-executive-morning-brief.json',
      nodes: [
        { role: 'SCHEDULE', title: 'Daily 08:00 UTC', cls: 'active' },
        { role: 'PARALLEL', title: 'Orders + Tickets', cls: 'active' },
        { role: 'MERGE', title: '3-Way Append', cls: 'active' },
        { role: 'CODE', title: 'Aggregate KPIs', cls: 'guard' },
        { role: 'AI', title: '10-Line Brief', cls: 'active' },
        { role: 'DELIVER', title: 'Slack + Email', cls: 'active' }
      ],
      payload: `MORNING BRIEF (08:00 UTC)\n• Revenue: $318.00 (2 orders)\n• Urgent Tickets: 1 open ("Package arrived damaged")\n• Unpaid Cash at Risk: $5,030.00 (3 invoices)`
    }
  ];

  const root = document.documentElement;
  const rig = document.getElementById('rig-3d');
  const scene = document.getElementById('scene-3d');
  const hudLabel = document.getElementById('hud-label');
  const hudAngle = document.getElementById('hud-angle');
  const canvasFile = document.getElementById('canvas-file');
  const nodeChain = document.getElementById('node-chain');
  const payloadBox = document.getElementById('payload-box');
  const chapters = Array.from(document.querySelectorAll('.chapter'));
  const hudBtns = Array.from(document.querySelectorAll('.hud-step-btn'));
  const motionToggle = document.getElementById('toggle-motion');
  const pipelineSection = document.getElementById('pipeline');
  const scrollBar = document.getElementById('scroll-bar');

  let activeStep = 0;
  let motionPaused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointerX = 0;
  let pointerY = 0;
  let scrollMicroX = 0;
  let scrollMicroY = 0;

  function applyTransform() {
    if (!rig) return;
    const s = STAGES[activeStep] || STAGES[0];
    const rx = s.rx + pointerY + scrollMicroX;
    const ry = s.ry + pointerX + scrollMicroY;
    root.style.setProperty('--rx', `${rx.toFixed(1)}deg`);
    root.style.setProperty('--ry', `${ry.toFixed(1)}deg`);
    root.style.setProperty('--rz', `${s.rz}deg`);
    root.style.setProperty('--tz', `${s.tz}px`);
    if (hudAngle) hudAngle.textContent = `ROT X: ${Math.round(rx)}° · Y: ${Math.round(ry)}°`;
  }

  function setStep(idx) {
    if (idx < 0 || idx >= STAGES.length) return;
    activeStep = idx;
    const s = STAGES[idx];
    if (hudLabel) hudLabel.textContent = s.hud;
    if (canvasFile) canvasFile.textContent = s.file;
    if (nodeChain) {
      nodeChain.innerHTML = s.nodes
        .map((n) => `<div class="n8n-node ${n.cls}"><small>${n.role}</small><strong>${n.title}</strong></div>`)
        .join('');
    }
    if (payloadBox) payloadBox.textContent = s.payload;
    chapters.forEach((c, i) => c.classList.toggle('is-active', i === idx));
    hudBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    applyTransform();
  }

  const observer = new IntersectionObserver(
    (entries) => {
      let best = null;
      for (const e of entries) {
        if (e.isIntersecting && (!best || e.intersectionRatio > best.intersectionRatio)) best = e;
      }
      if (best) {
        const idx = Number(best.target.dataset.step);
        if (!Number.isNaN(idx) && idx !== activeStep) setStep(idx);
      }
    },
    { rootMargin: '-22% 0px -35% 0px', threshold: [0.25, 0.5, 0.75] }
  );
  chapters.forEach((c) => observer.observe(c));

  chapters.forEach((c) => {
    const go = () => setStep(Number(c.dataset.step));
    c.addEventListener('click', go);
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });

  hudBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.goto);
      setStep(idx);
      chapters[idx]?.scrollIntoView({ behavior: motionPaused ? 'auto' : 'smooth', block: 'center' });
    });
  });

  let rafPending = false;
  window.addEventListener('scroll', () => {
    if (motionPaused || !pipelineSection || rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const rect = pipelineSection.getBoundingClientRect();
      const total = Math.max(1, rect.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / total));
      scrollMicroY = Math.sin(p * Math.PI * 3) * 6;
      scrollMicroX = Math.cos(p * Math.PI * 2) * 3.5;
      applyTransform();
    });
  }, { passive: true });

  scene?.addEventListener('pointermove', (e) => {
    if (motionPaused) return;
    const rect = scene.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    pointerY = -((e.clientY - rect.top) / rect.height - 0.5) * 10;
    applyTransform();
  });
  scene?.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
    applyTransform();
  });

  function syncMotion() {
    document.body.classList.toggle('motion-paused', motionPaused);
    if (motionToggle) motionToggle.textContent = motionPaused ? 'Resume 3D Motion' : 'Pause 3D Motion';
  }
  syncMotion();
  motionToggle?.addEventListener('click', () => {
    motionPaused = !motionPaused;
    syncMotion();
  });

  if (scrollBar && !CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
    const updateBar = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollBar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    updateBar();
  }

  // ROI Calculator
  const tasksRange = document.getElementById('tasks-range');
  const hoursRange = document.getElementById('hours-range');
  const tasksVal = document.getElementById('tasks-val');
  const hoursVal = document.getElementById('hours-val');
  const roiTotal = document.getElementById('roi-total');
  const roiBreakdown = document.getElementById('roi-breakdown');

  function updateRoi() {
    const tasks = Number(tasksRange.value);
    const hours = Number(hoursRange.value);
    tasksVal.textContent = `${tasks.toLocaleString()} tasks/mo`;
    hoursVal.textContent = `${hours} hrs/wk`;
    const zapierAnnual = Math.round((tasks / 1000) * 14) * 12;
    const timeAnnual = hours * 50 * 48;
    const total = zapierAnnual + timeAnnual;
    roiTotal.textContent = `$${total.toLocaleString()}/yr`;
    roiBreakdown.textContent = `~$${zapierAnnual.toLocaleString()}/yr Zapier fees avoided + ~$${timeAnnual.toLocaleString()}/yr manual ops time reclaimed`;
  }

  tasksRange?.addEventListener('input', updateRoi);
  hoursRange?.addEventListener('input', updateRoi);
  updateRoi();

  setStep(0);
})();
