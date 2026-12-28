/** Split-flap tiles, ported from GetLayers' Departure Board: two still halves, two leaves that turn, a spring landing. */
const FLIP = 40;
const EASE_IN = "cubic-bezier(.55,0,1,.45)";
const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ", DIGITS = "0123456789";
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

/* The landing spring as a WAAPI easing, folded at 1 so a flap taps its stop instead of passing it. */
function springEasing(k: number, c: number) {
  let x = 0, v = 0, t = 0, next = 1 / 60;
  const dt = 1 / 2000, pts = ["0"];
  while (t < 2) {
    v += (-k * (x - 1) - c * v) * dt; x += v * dt; t += dt;
    if (t >= next) { next += 1 / 60; pts.push((1 - Math.abs(1 - x)).toFixed(4)); if (Math.abs(x - 1) < 0.003 && Math.abs(v) < 0.05) break; }
  }
  pts.push("1");
  const ok = typeof CSS !== "undefined" && CSS.supports("transition-timing-function", "linear(0, 1)");
  return { easing: ok ? `linear(${pts.join(", ")})` : "cubic-bezier(.2,.9,.25,1)", ms: Math.round(t * 1000) };
}
let land: ReturnType<typeof springEasing> | undefined;

const drum = (ch: string) => (/\d/.test(ch) ? DIGITS : LETTERS.includes(ch) ? LETTERS : null);
/** n characters on the drum, ending at the target. */
export function runTo(target: string, n: number) {
  const d = drum(target);
  if (!d) return [target];
  const i = d.indexOf(target), out: string[] = [];
  for (let k = n - 1; k >= 0; k--) out.push(d[(i - k + d.length * 4) % d.length]);
  return out;
}

export class Flap {
  target: string;
  ch = " ";
  private roll_ = 0; private gen = 0; private busy: Promise<void> = Promise.resolve(); private anims: Animation[] | null = null;
  private sT; private sB; private lT; private lB; private leafT; private leafB;
  constructor(readonly el: HTMLElement) {
    this.target = el.dataset.ch || " ";
    el.innerHTML = '<span class="h t"><span class="g"></span></span><span class="h b"><span class="g"></span></span><span class="h t l"><span class="g"></span></span><span class="h b l"><span class="g"></span></span>';
    [this.sT, this.sB, this.lT, this.lB] = el.querySelectorAll<HTMLElement>(".g");
    this.leafT = this.lT.parentElement!; this.leafB = this.lB.parentElement!;
    this.set(this.target);
  }
  set(ch: string) {
    this.roll_++; this.gen++;
    this.anims?.forEach((a) => a.cancel()); this.anims = null;
    this.ch = ch; this.sT.textContent = this.sB.textContent = ch.trim();
    this.leafT.style.visibility = this.leafB.style.visibility = "";
  }
  private flip(next: string, last: boolean) {
    land ??= springEasing(210, 20);
    const cur = this.ch, g = this.gen;
    this.sT.textContent = next.trim(); this.lT.textContent = cur.trim(); this.lB.textContent = next.trim();
    this.leafT.style.visibility = this.leafB.style.visibility = "visible";
    const fall = last ? FLIP * 1.5 : FLIP * 0.5, rise = last ? land.ms : FLIP * 0.5;
    const a = this.leafT.animate([{ transform: "rotateX(0deg)", filter: "brightness(1)" }, { transform: "rotateX(-90deg)", filter: "brightness(.55)" }], { duration: fall, easing: EASE_IN, fill: "forwards" });
    const b = this.leafB.animate([{ transform: "rotateX(90deg)", filter: "brightness(1.35)" }, { transform: "rotateX(0deg)", filter: "brightness(1)" }], { duration: rise, delay: fall, easing: last ? land.easing : "linear", fill: "both" });
    this.anims = [a, b]; this.ch = next;
    return b.finished.then(() => {
      if (g !== this.gen) return;
      this.sB.textContent = next.trim();
      this.leafT.style.visibility = this.leafB.style.visibility = "";
      a.cancel(); b.cancel(); this.anims = null;
    }, () => {});
  }
  async roll(steps: number, delay = 0) {
    const id = ++this.roll_, seq = runTo(this.target, steps);
    if (delay) await wait(delay);
    for (let i = 0; i < seq.length; i++) {
      await this.busy;
      if (id !== this.roll_) return;
      if (seq[i] === this.ch) continue;
      this.busy = this.flip(seq[i], i === seq.length - 1);
    }
    await this.busy;
  }
}
