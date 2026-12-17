/* Psychedelic generated avatars: every person and organisation gets their own
   swirl of colour (and people get a little face). Same seed → same avatar. */
(function () {
  let n = 0;
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function avatar(seed, opts) {
    opts = opts || {};
    const h = hash(seed), id = 'av' + (n++);
    const hue = (k) => (h >>> (k * 4)) % 360;
    const a = hue(0), b = (a + 70 + hue(1) % 90) % 360, c = (a + 180 + hue(2) % 60) % 360, d = (a + 260) % 360;
    const r = (k, lo, hi) => lo + ((h >>> k) % (hi - lo));
    const blobs = [0, 1, 2, 3].map((i) => `<circle cx="${r(i * 3, 5, 95)}" cy="${r(i * 3 + 7, 5, 95)}" r="${r(i * 2 + 1, 18, 42)}" fill="hsl(${[b, c, d, a][i]},95%,${r(i + 9, 62, 78)}%)" opacity=".85"/>`).join('');
    const rings = `<circle cx="50" cy="50" r="${r(5, 26, 38)}" fill="none" stroke="hsl(${c},100%,88%)" stroke-width="3" opacity=".5"/>`;
    let face = '';
    if (opts.face !== false) {
      const eye = h % 4, mouth = (h >>> 3) % 4;
      const eyes = [
        '<circle cx="38" cy="46" r="6" fill="#fff"/><circle cx="62" cy="46" r="6" fill="#fff"/><circle cx="39" cy="47" r="3" fill="#141414"/><circle cx="63" cy="47" r="3" fill="#141414"/>',
        '<path d="M32 46q6-6 12 0M56 46q6-6 12 0" stroke="#141414" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
        '<rect x="28" y="40" width="44" height="11" rx="5.5" fill="#141414"/><rect x="31" y="42" width="12" height="3" rx="1.5" fill="#fff" opacity=".6"/>',
        '<circle cx="38" cy="46" r="7" fill="#fff"/><circle cx="62" cy="46" r="7" fill="#fff"/><circle cx="36" cy="45" r="3.5" fill="#141414"/><circle cx="60" cy="45" r="3.5" fill="#141414"/>'
      ][eye];
      const mouths = [
        '<path d="M40 62q10 9 20 0" stroke="#141414" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
        '<ellipse cx="50" cy="64" rx="6" ry="5" fill="#141414"/>',
        '<path d="M38 60q12 14 24 0z" fill="#141414"/><path d="M44 66q6 3 12 0" stroke="#FF7AA2" stroke-width="3" fill="none"/>',
        '<path d="M42 63h16" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/>'
      ][mouth];
      const cheeks = '<circle cx="30" cy="58" r="5" fill="#FF7AA2" opacity=".45"/><circle cx="70" cy="58" r="5" fill="#FF7AA2" opacity=".45"/>';
      face = eyes + mouths + cheeks;
    }
    const label = opts.label ? `<text x="50" y="58" text-anchor="middle" font-family="Bricolage Grotesque, Inter, sans-serif" font-weight="800" font-size="28" fill="#141414">${opts.label}</text>` : '';
    return `<svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${a},95%,80%)"/><stop offset="1" stop-color="hsl(${c},90%,70%)"/></linearGradient></defs><rect width="100" height="100" fill="url(#${id}g)"/><g filter="url(#${id})">${blobs}</g>${rings}${face}${label}</svg>`;
  }
  function cover(seed) {
    const h = hash(seed), id = 'cv' + (n++);
    const a = h % 360;
    const blobs = [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${(h >>> i) % 400}" cy="${(h >>> (i + 5)) % 160}" rx="${80 + (h >>> (i + 2)) % 90}" ry="${50 + (h >>> (i + 3)) % 50}" fill="hsl(${(a + i * 55) % 360},95%,72%)" opacity=".9"/>`).join('');
    return `<svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="${id}"><feGaussianBlur stdDeviation="22"/></filter></defs><rect width="400" height="160" fill="hsl(${(a + 200) % 360},90%,80%)"/><g filter="url(#${id})">${blobs}</g></svg>`;
  }
  window.Avatars = { avatar, cover, hash };
})();
