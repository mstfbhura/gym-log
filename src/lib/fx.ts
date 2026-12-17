// Small celebrations: confetti, a beep at the end of rest, and vibration.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const buzz = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    // Not supported.
  }
};

let ac: AudioContext | null = null;

/** Call from a click so later beeps are allowed to play. */
export function unlockAudio() {
  try {
    ac = ac || new (window.AudioContext || (window as any).webkitAudioContext)();
    ac.resume?.();
  } catch {
    // No audio.
  }
}

export function beep() {
  try {
    unlockAudio();
    if (!ac) return;
    [0, 0.18].forEach(d => {
      const o = ac!.createOscillator();
      const g = ac!.createGain();
      o.frequency.value = d ? 1175 : 880;
      o.connect(g);
      g.connect(ac!.destination);
      const t = ac!.currentTime + d;
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.start(t);
      o.stop(t + 0.3);
    });
  } catch {
    // No audio.
  }
}

/** Confetti in the theme's accent and data colors. */
export function confetti() {
  if (reduced()) return;
  const c = document.createElement('canvas');
  Object.assign(c.style, {position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '1000'});
  c.width = innerWidth;
  c.height = innerHeight;
  document.body.append(c);
  const css = getComputedStyle(document.querySelector('[data-astryx-theme]') || document.documentElement);
  const cols = [
    '--color-accent',
    '--color-data-categorical-blue',
    '--color-data-categorical-orange',
    '--color-data-categorical-pink',
    '--color-text-primary',
  ].map(v => css.getPropertyValue(v).trim() || 'gray');
  const x = c.getContext('2d')!;
  const ps = [...Array(150)].map(() => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80,
    y: innerHeight * 0.32,
    vx: (Math.random() - 0.5) * 15,
    vy: -(Math.random() * 13 + 5),
    s: 5 + Math.random() * 7,
    r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.4,
    c: cols[Math.floor(Math.random() * cols.length)],
  }));
  const t0 = performance.now();
  const f = (t: number) => {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.vy += 0.42;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.r);
      x.fillStyle = p.c;
      x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      x.restore();
    }
    if (t - t0 < 2000) requestAnimationFrame(f);
    else c.remove();
  };
  requestAnimationFrame(f);
}

/** Shrink an image to a JPEG blob no larger than `max` pixels on its long side. */
export async function shrink(file: Blob, max = 1024, q = 0.85): Promise<Blob> {
  try {
    const bm = await createImageBitmap(file);
    const sc = Math.min(1, max / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bm.width * sc);
    c.height = Math.round(bm.height * sc);
    c.getContext('2d')!.drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', q));
  } catch {
    return file;
  }
}

export const toDataURL = (b: Blob) =>
  new Promise<string>(r => {
    const fr = new FileReader();
    fr.onload = () => r(String(fr.result));
    fr.onerror = () => r('');
    fr.readAsDataURL(b);
  });
