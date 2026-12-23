const TOOL_ITEMS = [
  {
    id: 'sponge',
    label: 'Soapy Sponge',
    svg: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="7" y="15" width="34" height="22" rx="7" fill="#ffdf40" stroke="#e0a914" stroke-width="2"/><path d="M9 19c0-3 2.5-5 5.5-5h19c3 0 5.5 2 5.5 5v2H9v-2z" fill="#39c99b"/><circle cx="16" cy="27" r="2.2" fill="#e6b41e"/><circle cx="24" cy="30" r="2" fill="#e6b41e"/><circle cx="32" cy="26" r="2.3" fill="#e6b41e"/><circle cx="11" cy="35" r="4.5" fill="#ffffff" fill-opacity="0.9"/><circle cx="37" cy="14" r="4" fill="#ffffff" fill-opacity="0.9"/><circle cx="41" cy="20" r="2.6" fill="#d9f4ff"/></svg>`,
  },
  {
    id: 'hose',
    label: 'Water Hose',
    svg: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 19h17a4 4 0 0 1 0 8H18v-8z" fill="#2ea8ff"/><rect x="27" y="25" width="7" height="14" rx="3.5" transform="rotate(-14 27 25)" fill="#ffd233"/><rect x="13" y="20" width="6" height="6" rx="2" fill="#d8e7f0"/><path d="M12 22L4 16M12 23L3 23M12 24L4 30" stroke="#5ed4ff" stroke-width="2.6" stroke-linecap="round"/><circle cx="6" cy="14" r="2" fill="#8ae6ff"/><circle cx="5" cy="31" r="2" fill="#8ae6ff"/></svg>`,
  },
  {
    id: 'brush',
    label: 'Spinny Car-Wash Brush',
    svg: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="13" width="24" height="15" rx="7" fill="#3ad7c9"/><path d="M12 11v19M18 10v21M24 10v21M30 11v19" stroke="#ff5fa2" stroke-width="3.2" stroke-linecap="round"/><rect x="30" y="22" width="7" height="16" rx="3.5" transform="rotate(-24 30 22)" fill="#ffd233"/><circle cx="11" cy="12" r="3" fill="#ffffff"/><circle cx="29" cy="10" r="2.6" fill="#ffffff"/></svg>`,
  },
];

const RAIN_SVG = `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 28h19a7 7 0 0 0 1-13.9A9.5 9.5 0 0 0 17 12a7.5 7.5 0 0 0-2 16z" fill="#e6f6ff" stroke="#78c8f5" stroke-width="2"/><path d="M16 32l-2 6M24 32l-2 7M32 32l-2 6" stroke="#36b6ff" stroke-width="3" stroke-linecap="round"/></svg>`;

const BUBBLES_SVG = `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="19" cy="28" r="10" fill="#b8ecff" fill-opacity="0.72" stroke="#ffffff" stroke-width="2.2"/><circle cx="15.5" cy="24.5" r="2.8" fill="#ffffff"/><circle cx="33" cy="19" r="7.5" fill="#d9c4ff" fill-opacity="0.75" stroke="#ffffff" stroke-width="2"/><circle cx="30.5" cy="16.5" r="2" fill="#ffffff"/><circle cx="33" cy="34" r="5" fill="#ffc4e3" fill-opacity="0.78" stroke="#ffffff" stroke-width="1.8"/></svg>`;

export function createToolPicker(
  dockEl,
  { onToolSelect, onRainTrigger, onBubbleParty }
) {
  dockEl.innerHTML = '';
  const toolButtons = new Map();

  for (const item of TOOL_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.dataset.toolId = item.id;
    btn.setAttribute('aria-label', item.label);
    btn.title = item.label;
    btn.innerHTML = item.svg;

    btn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (onToolSelect) onToolSelect(item.id);
    });

    dockEl.appendChild(btn);
    toolButtons.set(item.id, btn);
  }

  const divider = document.createElement('div');
  divider.className = 'tool-divider';
  dockEl.appendChild(divider);

  // Raincloud shower action button
  const rainBtn = document.createElement('button');
  rainBtn.type = 'button';
  rainBtn.className = 'tool-btn action-btn rain-btn';
  rainBtn.setAttribute('aria-label', 'Raincloud shower rinse');
  rainBtn.title = 'Raincloud Shower!';
  rainBtn.innerHTML = RAIN_SVG;
  rainBtn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  rainBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (onRainTrigger) onRainTrigger();
  });
  dockEl.appendChild(rainBtn);

  // Bubble party action button (works on iPad touch + laptops, plus Spacebar!)
  const bubbleBtn = document.createElement('button');
  bubbleBtn.type = 'button';
  bubbleBtn.className = 'tool-btn action-btn bubble-btn';
  bubbleBtn.setAttribute('aria-label', 'Launch bubble party');
  bubbleBtn.title = 'Bubble Party! (or press Space)';
  bubbleBtn.innerHTML = BUBBLES_SVG;
  bubbleBtn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  bubbleBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (onBubbleParty) onBubbleParty();
  });
  dockEl.appendChild(bubbleBtn);

  function setActiveTool(toolId) {
    for (const [id, btn] of toolButtons.entries()) {
      const active = id === toolId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function setRainInvited(invited) {
    rainBtn.classList.toggle('is-invited', Boolean(invited));
  }

  function getRightRailWidth() {
    const rect = dockEl.getBoundingClientRect();
    return Math.round(rect.width + 16);
  }

  function dispose() {
    dockEl.innerHTML = '';
    toolButtons.clear();
  }

  return {
    setActiveTool,
    setRainInvited,
    getRightRailWidth,
    dispose,
  };
}
