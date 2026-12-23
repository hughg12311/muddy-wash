const FALLBACK_SVGS = {
  dinosaur: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="29" cy="40" rx="16" ry="11" fill="#4ed18f"/><path d="M40 35C44 26 45 18 48 16C52 14 57 16 57 20C57 24 52 25 49 25C47 30 46 37 42 40Z" fill="#4ed18f"/><circle cx="50" cy="19" r="2.2" fill="#1f2833"/><path d="M14 42L6 45L16 37Z" fill="#4ed18f"/><rect x="19" y="47" width="6" height="9" rx="3" fill="#3bb578"/><rect x="33" y="47" width="6" height="9" rx="3" fill="#3bb578"/></svg>`,
  trex: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="28" cy="36" rx="13" ry="14" fill="#ff8438"/><rect x="34" y="14" width="21" height="14" rx="6" fill="#ff8438"/><circle cx="43" cy="19" r="2.2" fill="#1f2833"/><path d="M16 38L5 41L17 31Z" fill="#ff8438"/><rect x="22" y="46" width="8" height="11" rx="4" fill="#e06722"/></svg>`,
  stegosaurus: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="22,26 27,16 32,26" fill="#ffd233"/><polygon points="31,25 36,15 41,25" fill="#ffd233"/><polygon points="15,31 19,22 24,30" fill="#ffd233"/><ellipse cx="30" cy="39" rx="16" ry="11" fill="#3eb8ff"/><circle cx="49" cy="37" r="6" fill="#3eb8ff"/><circle cx="51" cy="36" r="2" fill="#1f2833"/><path d="M15 40L6 43L16 34Z" fill="#3eb8ff"/><rect x="20" y="47" width="6" height="9" rx="3" fill="#2599de"/><rect x="35" y="47" width="6" height="9" rx="3" fill="#2599de"/></svg>`,
  triceratops: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="26" cy="40" rx="15" ry="11" fill="#9c72f5"/><ellipse cx="40" cy="31" rx="8" ry="12" fill="#9c72f5"/><ellipse cx="46" cy="36" rx="10" ry="8" fill="#9c72f5"/><polygon points="48,29 57,23 50,33" fill="#fff5d6"/><polygon points="53,35 59,31 55,38" fill="#fff5d6"/><circle cx="47" cy="34" r="2" fill="#1f2833"/><rect x="17" y="47" width="6" height="9" rx="3" fill="#7c50d9"/><rect x="31" y="47" width="6" height="9" rx="3" fill="#7c50d9"/></svg>`,
  monsterTruck: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="24" width="42" height="14" rx="5" fill="#ff524f"/><rect x="26" y="14" width="18" height="12" rx="4" fill="#ff524f"/><rect x="30" y="17" width="11" height="7" rx="2" fill="#88dcff"/><circle cx="20" cy="44" r="11" fill="#313842"/><circle cx="20" cy="44" r="5" fill="#ffd23f"/><circle cx="44" cy="44" r="11" fill="#313842"/><circle cx="44" cy="44" r="5" fill="#ffd23f"/></svg>`,
  garbageTruck: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="18" width="31" height="24" rx="5" fill="#4ed18f"/><rect x="12" y="27" width="25" height="5" rx="2" fill="#ffffff"/><rect x="40" y="22" width="15" height="20" rx="4" fill="#ffd233"/><rect x="44" y="25" width="8" height="7" rx="2" fill="#88dcff"/><circle cx="19" cy="45" r="7" fill="#323944"/><circle cx="33" cy="45" r="7" fill="#323944"/><circle cx="47" cy="45" r="7" fill="#323944"/></svg>`,
  digger: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="42" width="28" height="10" rx="5" fill="#323944"/><rect x="14" y="22" width="20" height="20" rx="4" fill="#ffc928"/><rect x="20" y="25" width="11" height="9" rx="2" fill="#88dcff"/><path d="M33 32L45 18L53 33" stroke="#ffc928" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 33H58L55 43H47Z" fill="#4b5766"/></svg>`,
  tractor: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="14" y="14" width="18" height="22" rx="4" fill="#4ed18f"/><rect x="17" y="18" width="12" height="10" rx="2" fill="#88dcff"/><rect x="30" y="26" width="21" height="13" rx="4" fill="#4ed18f"/><rect x="42" y="15" width="3.5" height="12" rx="1.5" fill="#46515e"/><circle cx="21" cy="43" r="11" fill="#313842"/><circle cx="21" cy="43" r="5.5" fill="#ffd233"/><circle cx="47" cy="47" r="7" fill="#313842"/><circle cx="47" cy="47" r="3.4" fill="#ffd233"/></svg>`,
};

export function createPicker(dockEl, subjects, thumbnails, { onSelect }) {
  dockEl.innerHTML = '';
  const buttons = new Map();

  for (const subject of subjects) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-btn';
    btn.dataset.subjectId = subject.id;
    btn.setAttribute('aria-label', `Wash ${subject.label}`);
    btn.title = subject.label;

    const thumbUrl = thumbnails.get(subject.id);
    if (thumbUrl) {
      const img = document.createElement('img');
      img.src = thumbUrl;
      img.alt = subject.label;
      img.draggable = false;
      btn.appendChild(img);
    } else {
      btn.innerHTML = FALLBACK_SVGS[subject.id] || '';
    }

    // Stop canvas pointer events & trigger immediate subject switch
    btn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });

    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (onSelect) {
        onSelect(subject.id);
      }
    });

    dockEl.appendChild(btn);
    buttons.set(subject.id, btn);
  }

  function setActive(subjectId) {
    for (const [id, btn] of buttons.entries()) {
      const active = id === subjectId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function updateThumbnail(subjectId, thumbUrl) {
    const btn = buttons.get(subjectId);
    if (!btn || !thumbUrl) return;
    let img = btn.querySelector('img');
    if (!img) {
      btn.innerHTML = '';
      img = document.createElement('img');
      img.alt = btn.title || subjectId;
      img.draggable = false;
      btn.appendChild(img);
    }
    img.src = thumbUrl;
  }

  function getDockHeight() {
    const rect = dockEl.getBoundingClientRect();
    return Math.round(rect.height + 24);
  }

  function dispose() {
    dockEl.innerHTML = '';
    buttons.clear();
  }

  return {
    setActive,
    updateThumbnail,
    getDockHeight,
    dispose,
  };
}
