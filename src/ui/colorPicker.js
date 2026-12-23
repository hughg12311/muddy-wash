import { CONFIG } from '../config.js';

const SPLAT_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5c2.9 0 4.3 3.7 7 4.4 2.8.8 6.4-1.8 8.4.4 2 2.2-.8 5.8-.1 8.6.7 2.8 4.7 4.4 4.7 7.3 0 2.9-3.9 4.5-4.9 7.2-1 2.7 1.1 6.6-1.2 8.5-2.3 1.9-5.9-.5-8.7.2-2.7.7-4.5 4.4-7.4 4.4-2.9 0-4.4-3.7-7.1-4.6-2.7-.9-6.6 1.2-8.5-1.1-1.9-2.3.7-5.9 0-8.6-.7-2.8-4.7-4.4-4.7-7.3 0-2.9 3.8-4.5 4.8-7.2 1-2.7-1.2-6.6 1.1-8.5 2.3-1.9 5.9.6 8.6-.1C19.6 8.9 21.1 5 24 5z" fill="currentColor"/><circle cx="17" cy="17" r="3.2" fill="#ffffff" fill-opacity="0.38"/><circle cx="13.5" cy="23" r="1.6" fill="#ffffff" fill-opacity="0.3"/></svg>`;

export function createColorPicker({
  toyDockEl,
  mudDockEl,
  onToyColorSelect,
  onMudColorSelect,
}) {
  toyDockEl.innerHTML = '';
  mudDockEl.innerHTML = '';

  const toyButtons = new Map();
  const mudButtons = new Map();

  for (const swatch of CONFIG.COLORS.TOY_SWATCHES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'color-swatch toy-swatch';
    btn.dataset.colorHex = swatch.hex.toLowerCase();
    btn.style.setProperty('--swatch-color', swatch.hex);
    btn.setAttribute('aria-label', `Paint toy ${swatch.label}`);
    btn.title = `Toy: ${swatch.label}`;

    btn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (onToyColorSelect) onToyColorSelect(swatch.hex);
    });

    toyDockEl.appendChild(btn);
    toyButtons.set(swatch.hex.toLowerCase(), btn);
  }

  for (const swatch of CONFIG.COLORS.MUD_SWATCHES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'color-swatch mud-swatch';
    btn.dataset.colorHex = swatch.hex.toLowerCase();
    btn.style.color = swatch.hex;
    btn.setAttribute('aria-label', `Change mud to ${swatch.label}`);
    btn.title = `Mud: ${swatch.label}`;
    btn.innerHTML = SPLAT_SVG;

    btn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (onMudColorSelect) onMudColorSelect(swatch.hex);
    });

    mudDockEl.appendChild(btn);
    mudButtons.set(swatch.hex.toLowerCase(), btn);
  }

  function setActiveToyColor(hex) {
    const normalized = (hex || '').toLowerCase();
    for (const [key, btn] of toyButtons.entries()) {
      const active = key === normalized;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function setActiveMudColor(hex) {
    const normalized = (hex || '').toLowerCase();
    for (const [key, btn] of mudButtons.entries()) {
      const active = key === normalized;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function getLeftRailWidth() {
    const rect = toyDockEl.getBoundingClientRect();
    return Math.round(rect.width + 16);
  }

  function dispose() {
    toyDockEl.innerHTML = '';
    mudDockEl.innerHTML = '';
    toyButtons.clear();
    mudButtons.clear();
  }

  return {
    setActiveToyColor,
    setActiveMudColor,
    getLeftRailWidth,
    dispose,
  };
}
