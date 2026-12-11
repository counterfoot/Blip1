// Category definitions and original blip glyphs (24x24, drawn for this app).
// F = glyph colour, B = badge colour (used for cut-outs inside glyphs).
(function () {
  const F = 'style="fill:var(--f)"', B = 'style="fill:var(--b)"';
  const p = (d, s = F, extra = '') => `<path ${s} ${extra} d="${d}"/>`;
  const c = (x, y, r, s = F) => `<circle ${s} cx="${x}" cy="${y}" r="${r}"/>`;

  function checker() {
    let out = `<rect x="4" y="2.5" width="1.8" height="19" ${F}/><rect x="5.8" y="3.5" width="15" height="10" ${B} stroke="var(--f)" stroke-width="1"/>`;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++)
      if ((r + k) % 2 === 0) out += `<rect x="${5.8 + k * 3.75}" y="${3.5 + r * 3.33}" width="3.75" height="3.34" ${F}/>`;
    return out;
  }

  const G = {
    work: c(12, 5.5, 3.3) + p('M4.5 22v-4.2C4.5 14.6 7 12 10.2 12h3.6c3.2 0 5.7 2.6 5.7 5.8V22z') + p('M12 12.6l-1.3 1.6 1.3 5.6 1.3-5.6z', B) + p('M10.2 12l1.8 2.2 1.8-2.2z', B),
    family: c(7.6, 5.2, 2.6) + c(16.4, 5.2, 2.6) + p('M3.8 21.5v-7c0-2 1.6-3.6 3.8-3.6s3.8 1.6 3.8 3.6v7z') + p('M16.4 10.9c-1.5 0-2.6 1-3 2.4l-1.6 6h2.4v2.2h4.4v-2.2H21l-1.6-6c-.4-1.4-1.5-2.4-3-2.4z'),
    car: p('M4.8 10.6l1.7-4.4C6.9 5.2 7.8 4.6 8.9 4.6h6.2c1.1 0 2 .6 2.4 1.6l1.7 4.4c1.2.3 2.1 1.3 2.1 2.6V18h-2v1.6a1.6 1.6 0 0 1-3.2 0V18H7.9v1.6a1.6 1.6 0 0 1-3.2 0V18h-2v-4.8c0-1.3.9-2.3 2.1-2.6z') + p('M7 10.3l1.2-3.2c.1-.3.4-.5.7-.5h6.2c.3 0 .6.2.7.5l1.2 3.2z', B) + c(6.4, 14, 1.3, B) + c(17.6, 14, 1.3, B),
    mechanic: p('M21.6 6.2l-3.3 3.3-3-.8-.8-3 3.3-3.3a5.6 5.6 0 0 0-7.1 7.1L2.9 17.3a2.4 2.4 0 0 0 3.4 3.4l7.8-7.8a5.6 5.6 0 0 0 7.5-6.7z'),
    track: checker(),
    airport: p('M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'),
    train: p('M12 2C8 2 4 2.5 4 6v9.5A3.5 3.5 0 0 0 7.5 19L6 20.5v.5h2.2l2-2h3.6l2 2H18v-.5L16.5 19a3.5 3.5 0 0 0 3.5-3.5V6c0-3.5-3.6-4-8-4z') + p('M6 6h12v5H6z', B) + c(8.5, 15, 1.4, B) + c(15.5, 15, 1.4, B),
    metro: c(12, 12, 10) + p('M6.8 16.5V7.5h2.1l3.1 4.6 3.1-4.6h2.1v9h-2.1v-5.7L12 15l-3.1-4.2v5.7z', B),
    restaurant: `<circle cx="12.5" cy="12" r="5.6" fill="none" stroke="var(--f)" stroke-width="1.8"/><circle cx="12.5" cy="12" r="2.8" fill="none" stroke="var(--f)" stroke-width="1"/>` + p('M2 3v5c0 1 .6 1.8 1.4 2.1V21h1.6V10.1C5.8 9.8 6.4 9 6.4 8V3H5.3v4.4h-.6V3h-.9v4.4h-.6V3z') + p('M21.8 3c-1.5.6-2.4 2.4-2.4 4.6V13h1v8h1.4z'),
    hair: p('M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zM19 3l-6 6 2 2 7-7V3z'),
    supermarket: p('M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.6-1.35 2.45c-.16.28-.25.61-.25.95 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z'),
    gym: `<rect x="5.5" y="10.8" width="13" height="2.4" ${F}/><rect x="3.4" y="6.5" width="3.4" height="11" rx="1" ${F}/><rect x="17.2" y="6.5" width="3.4" height="11" rx="1" ${F}/><rect x="1" y="9" width="2.4" height="6" rx=".8" ${F}/><rect x="20.6" y="9" width="2.4" height="6" rx=".8" ${F}/>`,
    bank: p('M4 10v7h3v-7zm6 0v7h3v-7zM2 22h19v-3H2zm14-12v7h3v-7zm-4.5-9L2 6v2h19V6z'),
    home: p('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z'),
    friends: c(7, 5.4, 2.6) + p('M2.5 22v-7.4C2.5 12 4.5 10 7 10s4.5 2 4.5 4.6V22z') + p('M13 3h9l-3.8 4.6V12h2v1.4h-5.4V12h2V7.6z'),
    health: p('M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'),
    pharmacy: `<g transform="rotate(-45 12 12)"><rect x="2.5" y="8" width="19" height="8" rx="4" ${F}/><rect x="12" y="9.3" width="8.2" height="5.4" rx="2.7" ${B}/></g>`,
    fuel: p('M19.77 7.23l-3.72-3.72L15 4.56l2.11 2.11c-.94.36-1.61 1.26-1.61 2.33 0 1.38 1.12 2.5 2.5 2.5.36 0 .69-.08 1-.21v7.21c0 .55-.45 1-1 1s-1-.45-1-1V14c0-1.1-.9-2-2-2h-1V5c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2v16h10v-7.5h1.5v5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V9c0-.69-.28-1.32-.73-1.77zM12 10H6V5h6z'),
    pet: c(4.5, 9.5, 2.4) + c(9, 5.2, 2.4) + c(15, 5.2, 2.4) + c(19.5, 9.5, 2.4) + p('M17.3 14.9c-.9-1-1.6-1.9-2.5-2.9-.5-.5-1-1.1-1.7-1.3-.4-.1-.7-.1-1.1-.1s-.8 0-1.1.1c-.7.2-1.3.8-1.7 1.3-.9 1-1.6 1.9-2.5 2.9-1.3 1.3-2.9 2.8-2.6 4.8.3 1 1 2 2.3 2.3.7.2 3.1-.4 5.5-.4h.2c2.5 0 4.8.6 5.5.4 1.3-.3 2-1.3 2.3-2.3.3-2-1.3-3.5-2.6-4.8z'),
    paperwork: p('M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8zm2 16H8v-2h8zm0-4H8v-2h8zm-3-5V3.5L18.5 9z'),
    shopping: p('M8 3L2 6l2 5 2-1v11h12V10l2 1 2-5-6-3c-.5 1.7-2.1 3-4 3S8.5 4.7 8 3z'),
    coffee: p('M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.9 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2zM2 21h18v-2H2z'),
    hotel: p('M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z'),
    parking: p('M6.5 3h7a5.5 5.5 0 0 1 0 11h-3.3v7H6.5zm3.7 3.3v4.4h3.1a2.2 2.2 0 0 0 0-4.4z', F, 'fill-rule="evenodd"'),
    deadline: p('M9.8 2.5h4.4l-.7 12.5h-3zM12 17a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z'),
    other: p('M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'),
  };

  const BW = ['#ffffff', '#111111'];
  // [id, label, badge colour, glyph colour]
  const CATS = [
    ['work', 'Work', '#c3b1ff', '#16121f'],
    ['family', 'Family', '#ff4fa3', '#16121f'],
    ['friends', 'Friends', '#ff4fa3', '#16121f'],
    ['home', 'Home', '#2f8cff', '#ffffff'],
    ['car', 'Car', '#2f8cff', '#ffffff'],
    ['mechanic', 'Mechanic', '#c3b1ff', '#16121f'],
    ['track', 'Race track', ...BW],
    ['airport', 'Airport', ...BW],
    ['train', 'Train station', ...BW],
    ['metro', 'Metro station', ...BW],
    ['restaurant', 'Restaurant', ...BW],
    ['coffee', 'Coffee / bar', ...BW],
    ['hair', 'Hairdresser', ...BW],
    ['supermarket', 'Supermarket', ...BW],
    ['shopping', 'Shopping', ...BW],
    ['gym', 'Gym', ...BW],
    ['bank', 'Bank', '#8fe39c', '#10241a'],
    ['paperwork', 'Paperwork / admin', '#8fe39c', '#10241a'],
    ['health', 'Health / doctor', '#ffffff', '#e5383b'],
    ['pharmacy', 'Pharmacy', '#ffffff', '#e5383b'],
    ['fuel', 'Petrol station', ...BW],
    ['parking', 'Parking', '#2f8cff', '#ffffff'],
    ['pet', 'Pet / vet', '#ff9a3c', '#1f1406'],
    ['hotel', 'Hotel / travel', ...BW],
    ['deadline', 'Deadline', '#ffd23f', '#1f1a06'],
    ['other', 'Other', '#d9dde6', '#16121f'],
  ].map(([id, label, bg, fg]) => ({ id, label, bg, fg }));

  const byId = Object.fromEntries(CATS.map(c => [c.id, c]));
  function glyph(id, size = 20) {
    const k = byId[id] || byId.other;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="--f:${k.fg};--b:${k.bg}" aria-hidden="true">${G[id] || G.other}</svg>`;
  }
  function badge(id, size = 30) {
    const k = byId[id] || byId.other;
    return `<span class="badge" style="width:${size}px;height:${size}px;background:${k.bg}">${glyph(id, Math.round(size * 0.66))}</span>`;
  }
  window.CATS = CATS; window.CAT = byId; window.glyph = glyph; window.badge = badge;
})();
