import { Rect, Vec2 } from './types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export class VfxSystem {
  particles: Particle[] = [];
  shake = 0;

  addShake(amount: number): void {
    this.shake = Math.min(18, this.shake + amount);
  }

  spawnBurst(x: number, y: number, color: string, count = 16, speed = 220): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.35 + Math.random() * 0.75);
      const life = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life,
        maxLife: life,
        size: 2 + Math.random() * 2.5,
        color
      });
    }
  }

  spawnTrail(x: number, y: number, color: string): void {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 20,
      life: 0.22,
      maxLife: 0.22,
      size: 2.2,
      color
    });
  }

  update(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 36);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  renderParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

/** Computes a 2D raycast visibility polygon from `origin` against blocking rects. */
export function computeVisibilityPolygon(
  origin: Vec2,
  blockers: Rect[],
  worldW: number,
  worldH: number
): Vec2[] {
  const segments: Segment[] = [
    { ax: 0, ay: 0, bx: worldW, by: 0 },
    { ax: worldW, ay: 0, bx: worldW, by: worldH },
    { ax: worldW, ay: worldH, bx: 0, by: worldH },
    { ax: 0, ay: worldH, bx: 0, by: 0 }
  ];

  const points: Vec2[] = [];
  for (const r of blockers) {
    const x1 = r.x;
    const y1 = r.y;
    const x2 = r.x + r.w;
    const y2 = r.y + r.h;
    segments.push(
      { ax: x1, ay: y1, bx: x2, by: y1 },
      { ax: x2, ay: y1, bx: x2, by: y2 },
      { ax: x2, ay: y2, bx: x1, by: y2 },
      { ax: x1, ay: y2, bx: x1, by: y1 }
    );
    points.push({ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }, { x: x1, y: y2 });
  }

  const angles: number[] = [];
  for (const pt of points) {
    const a = Math.atan2(pt.y - origin.y, pt.x - origin.x);
    angles.push(a - 0.0004, a, a + 0.0004);
  }
  // Add fallback ring rays for smooth outer coverage
  for (let i = 0; i < 36; i++) {
    angles.push((Math.PI * 2 * i) / 36 - Math.PI);
  }

  const hits: { angle: number; x: number; y: number }[] = [];
  for (const angle of angles) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let closestT = Infinity;

    for (const s of segments) {
      const rx = s.bx - s.ax;
      const ry = s.by - s.ay;
      const denom = dx * ry - dy * rx;
      if (Math.abs(denom) < 1e-7) continue;
      const qpx = s.ax - origin.x;
      const qpy = s.ay - origin.y;
      const t = (qpx * ry - qpy * rx) / denom;
      const u = (qpx * dy - qpy * dx) / denom;
      if (t >= 0 && u >= 0 && u <= 1 && t < closestT) {
        closestT = t;
      }
    }

    if (closestT < Infinity) {
      hits.push({
        angle,
        x: origin.x + dx * closestT,
        y: origin.y + dy * closestT
      });
    }
  }

  hits.sort((a, b) => a.angle - b.angle);
  return hits.map((h) => ({ x: h.x, y: h.y }));
}
