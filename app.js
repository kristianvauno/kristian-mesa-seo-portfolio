const header = document.querySelector('.site-header');
const menu = header.querySelector('.toggle');
const links = [...header.querySelectorAll('nav a')];
const agency = document.getElementById('agency');
const mobile = matchMedia('(max-width: 760px)');

document.getElementById('year').textContent = new Date().getFullYear();
menu.hidden = false;
const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
menu.addEventListener('click', () => {
  if (menu.getAttribute('aria-expanded') === 'false') {
    menu.setAttribute('aria-expanded', 'true');
    links[0].focus({ preventScroll: true });
  } else {
    closeMenu();
  }
});
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
mobile.addEventListener('change', closeMenu);

const targets = links.map(link => document.querySelector(link.hash));
targets.push(document.getElementById('contact'));
let current = -1;
function highlightSection() {
  let active = 0;
  targets.forEach((target, index) => {
    if (target.getBoundingClientRect().top <= header.offsetHeight + 45) active = index;
  });
  if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = targets.length - 1;
  if (active === current) return;
  current = active;
  links.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', highlightSection, {passive:true});
addEventListener('resize', highlightSection);
highlightSection();

// Continue to support bookmarked sections from the previous portfolio.
const aliases = {language:'work', why:'services', offer:'services', faq:'contact', experience:'about'};
function resolveLink() {
  const id = location.hash.slice(1);
  if (id === 'agency') agency.open = true;
  if (Object.hasOwn(aliases, id)) document.getElementById(aliases[id]).scrollIntoView();
}
resolveLink();
addEventListener('hashchange', resolveLink);
document.querySelector('a[href="#agency"]').addEventListener('click', () => { agency.open = true; });

const report = document.getElementById('report');
const title = document.getElementById('report-title');
const story = document.getElementById('story');
const chart = document.getElementById('chart');
const fullSize = document.getElementById('full');
document.querySelectorAll('.report-link').forEach(link => {
  link.addEventListener('click', event => {
    if (!report.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    title.textContent = link.dataset.title;
    const copy = document.getElementById(link.dataset.report);
    story.replaceChildren();
    if (copy) story.append(copy.content.cloneNode(true));
    else {
      const summary = document.createElement('p');
      summary.textContent = 'Cloud 7 Agency · ' + link.querySelector('span').textContent;
      story.append(summary);
    }
    chart.alt = 'Google Search Console performance report for ' + link.dataset.title;
    chart.src = fullSize.href = link.href;
    report.showModal();
    report.scrollTop = 0;
  });
});
report.addEventListener('click', event => {
  if (event.target === report) report.close();
});

report.querySelector('a[href="#contact"]').addEventListener('click', () => report.close());

// Keep the native FormSubmit action for visitors without JavaScript.
const inquiryForm = document.querySelector('.form');
const submitButton = inquiryForm.querySelector('button');
const buttonLabel = submitButton.querySelector('span');
const inquiryStatus = inquiryForm.querySelector('.form-status');

inquiryForm.addEventListener('input', () => {
  if (!submitButton.disabled) inquiryStatus.replaceChildren();
});

inquiryForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  for (const field of inquiryForm.querySelectorAll('[name="name"], textarea')) {
    field.value = field.value.trim();
  }
  if (!inquiryForm.reportValidity() || inquiryForm.elements._honey.value) return;
  const fields = new URLSearchParams(new FormData(inquiryForm));
  const endpoint = new URL(inquiryForm.action);
  endpoint.pathname = '/ajax' + endpoint.pathname;
  fields.set('_url', location.origin + location.pathname);
  const controls = inquiryForm.querySelectorAll('label input, select, textarea, button');
  controls.forEach(control => { control.disabled = true; });
  buttonLabel.textContent = 'Sending…';
  inquiryStatus.removeAttribute('data-error');
  inquiryStatus.textContent = '';
  const controller = new AbortController();
  const reminder = setTimeout(() => {
    inquiryStatus.textContent = 'Still waiting for confirmation. Please keep this page open and avoid sending a second copy.';
  }, 8000);
  const timer = setTimeout(() => controller.abort(), 65000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: fields,
      signal: controller.signal
    });
    const result = await response.json();
    if (!response.ok || (result.success !== true && result.success !== 'true') ||
        /activat|confirm your email/i.test(result.message || '')) {
      throw new Error('Unconfirmed inquiry');
    }
    inquiryForm.reset();
    inquiryStatus.textContent = 'Thanks! Your inquiry was sent. I’ll reply by email.';
  } catch {
    inquiryStatus.setAttribute('data-error', '');
    const link = document.createElement('a');
    const address = document.querySelector('#contact a[href^="mailto:"]').href;
    const subject = 'Portfolio inquiry — ' + fields.get('subject');
    const body = [fields.get('name'), fields.get('email'), '', fields.get('message')].join('\r\n');
    link.href = address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    link.textContent = 'Open an email draft';
    inquiryStatus.replaceChildren('Delivery is unconfirmed. Your inquiry may already have arrived. Your message is still here. ', link, '.');
  } finally {
    clearTimeout(reminder);
    clearTimeout(timer);
    controls.forEach(control => { control.disabled = false; });
    buttonLabel.textContent = 'Send my inquiry';
  }
});

// Carry the visitor’s choice into the form.
const service = document.querySelector('.form [name="subject"]');
document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => { service.value = link.dataset.service; });
});

const hero = document.querySelector('.hero');
const scene = document.querySelector('.scene');
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
function tiltScene(event) {
  const rect = hero.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - .5;
  const y = (event.clientY - rect.top) / rect.height - .5;
  scene.style.setProperty('--yaw', x * 9 + 'deg');
  scene.style.setProperty('--tilt', -y * 7 + 'deg');
  scene.style.setProperty('--front-x', x * 15 + 'px');
  scene.style.setProperty('--front-y', y * 10 + 'px');
  hero.style.setProperty('--back-x', -x * 26 + 'px');
  hero.style.setProperty('--back-y', -y * 17 + 'px');
}
function resetScene() {
  scene.style.removeProperty('--yaw');
  scene.style.removeProperty('--tilt');
  scene.style.removeProperty('--front-x');
  scene.style.removeProperty('--front-y');
  hero.style.removeProperty('--back-x');
  hero.style.removeProperty('--back-y');
}

// Tilt the hardware around a stationary preview area so its motion never moves the pointer target.
const previews = document.querySelectorAll('.projects .shot');
function tiltDevices(event) {
  const shot = event.currentTarget;
  const rect = shot.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - .5;
  const y = (event.clientY - rect.top) / rect.height - .5;
  shot.style.setProperty('--turn', x * 14 + 'deg');
  shot.style.setProperty('--pitch', -y * 8 + 'deg');
}
function resetDevices(shot) {
  shot.style.removeProperty('--turn');
  shot.style.removeProperty('--pitch');
}
previews.forEach(shot => shot.addEventListener('pointerleave', () => resetDevices(shot)));

// The visitor can stop looping motion independently of the system setting.
const page = document.documentElement;
const motionButton = document.querySelector('.motion-toggle');
const motionKey = 'portfolio-motion';
function updateMotion() {
  const playing = page.dataset.motion === 'on';
  const label = playing ? 'Pause background motion' : 'Play background motion';
  motionButton.setAttribute('aria-label', label);
  motionButton.title = label;
  if (playing && motion.matches) {
    hero.addEventListener('pointermove', tiltScene);
    previews.forEach(shot => shot.addEventListener('pointermove', tiltDevices));
  } else {
    hero.removeEventListener('pointermove', tiltScene);
    resetScene();
    previews.forEach(shot => {
      shot.removeEventListener('pointermove', tiltDevices);
      resetDevices(shot);
    });
  }
}

try {
  page.dataset.motion = localStorage.getItem(motionKey) === 'off' ? 'off' : 'on';
} catch { page.dataset.motion = 'on'; }
motionButton.hidden = false;
motionButton.addEventListener('click', () => {
  page.dataset.motion = page.dataset.motion === 'on' ? 'off' : 'on';
  updateMotion();
  try { localStorage.setItem(motionKey, page.dataset.motion); } catch { /* Session only. */ }
});
updateMotion();
motion.addEventListener('change', updateMotion);
hero.addEventListener('pointerleave', resetScene);

if ('IntersectionObserver' in window) {
  const ambient = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('offscreen', !entry.isIntersecting);
    }
  });
  ambient.observe(hero);
  previews.forEach(shot => ambient.observe(shot));
  document.querySelectorAll('main > section').forEach(section => ambient.observe(section));

  // Add one entrance on arrival. Nothing is hidden while waiting for the observer.
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('shown');
      entrance.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px 12px'});
  const sections = document.querySelectorAll(
    '.heading, .case, .next-step, .projects a, .service-layout > div, .photo, .bio, .tools, .contact-layout > *'
  );
  sections.forEach(section => entrance.observe(section));
}

// Both samples share a view, so visitors can compare them at the same size.
const views = document.querySelector('.views');
const projects = document.getElementById('project-previews');
views.hidden = false;
views.addEventListener('click', event => {
  const choice = event.target.closest('button[data-view]');
  if (!choice) return;
  projects.dataset.view = choice.dataset.view;
  for (const button of views.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === choice));
  }
});
