import { getEchoFrameAt } from './engine';
import { LEVELS, WORLD_HEIGHT, WORLD_WIDTH } from './levels';
import { GameState, RunProgress } from './types';
import { VfxSystem, computeVisibilityPolygon } from './vfx';

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  aimWorld: { x: number; y: number },
  vfx: VfxSystem,
  muted: boolean,
  progress: RunProgress
): void {
  ctx.save();
  if (vfx.shake > 0.2) {
    const sx = (Math.random() - 0.5) * vfx.shake;
    const sy = (Math.random() - 0.5) * vfx.shake;
    ctx.translate(sx, sy);
  }

  // Background
  ctx.fillStyle = '#090A0F';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Subtle tactical grid
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  ctx.beginPath();
  for (let x = gridSize; x < WORLD_WIDTH; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_HEIGHT);
  }
  for (let y = gridSize; y < WORLD_HEIGHT; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
  }
  ctx.stroke();

  // Conveyors
  for (const conv of state.level.conveyors ?? []) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.fillRect(conv.x, conv.y, conv.w, conv.h);
    ctx.strokeRect(conv.x, conv.y, conv.w, conv.h);

    const ang = Math.atan2(conv.vy, conv.vx);
    const step = 28;
    const offset = ((performance.now() * 0.06) % step);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 2;
    for (let cx = conv.x + 14; cx < conv.x + conv.w - 8; cx += step) {
      for (let cy = conv.y + 14; cy < conv.y + conv.h - 8; cy += step) {
        const px = cx + Math.cos(ang) * (offset - step * 0.5);
        const py = cy + Math.sin(ang) * (offset - step * 0.5);
        if (px < conv.x + 6 || px > conv.x + conv.w - 6 || py < conv.y + 6 || py > conv.y + conv.h - 6) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-5, -5);
        ctx.lineTo(4, 0);
        ctx.lineTo(-5, 5);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // One-way Phase Doors
  for (const pd of state.level.phaseDoors ?? []) {
    ctx.save();
    ctx.fillStyle = 'rgba(123, 255, 79, 0.12)';
    ctx.strokeStyle = '#7BFF4F';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.fillRect(pd.x, pd.y, pd.w, pd.h);
    ctx.strokeRect(pd.x, pd.y, pd.w, pd.h);
    ctx.setLineDash([]);

    const cx = pd.x + pd.w / 2;
    const cy = pd.y + pd.h / 2;
    const dirAng =
      pd.allowDir === 'right' ? 0 : pd.allowDir === 'down' ? Math.PI / 2 : pd.allowDir === 'left' ? Math.PI : -Math.PI / 2;
    ctx.translate(cx, cy);
    ctx.rotate(dirAng);
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(6, 0);
    ctx.lineTo(-6, 6);
    ctx.stroke();
    ctx.restore();
  }

  // Pressure plates
  for (const plate of state.plates) {
    const color = plate.color ?? '#FFB800';
    ctx.save();
    ctx.beginPath();
    ctx.arc(plate.x, plate.y, plate.radius, 0, Math.PI * 2);
    ctx.fillStyle = plate.active ? `${color}44` : `${color}14`;
    ctx.fill();
    ctx.lineWidth = plate.active ? 3 : 2;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = plate.active ? 18 : 6;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plate.id, plate.x, plate.y);
    ctx.restore();
  }

  // Goal core
  const g = state.level.goal;
  const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(g.x, g.y, g.radius * pulse, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(123, 255, 79, 0.14)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#7BFF4F';
  ctx.shadowColor = '#7BFF4F';
  ctx.shadowBlur = 20;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(g.x, g.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#7BFF4F';
  ctx.fill();

  ctx.fillStyle = '#7BFF4F';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', g.x, g.y - g.radius - 10);
  ctx.restore();

  // Doors
  for (const door of state.doors) {
    ctx.save();
    const alpha = 1 - door.openProgress * 0.85;
    ctx.fillStyle = door.open
      ? `rgba(123, 255, 79, ${alpha * 0.25})`
      : 'rgba(255, 59, 92, 0.25)';
    ctx.strokeStyle = door.open ? '#7BFF4F' : '#FF3B5C';
    ctx.lineWidth = 2;
    ctx.shadowColor = door.open ? '#7BFF4F' : '#FF3B5C';
    ctx.shadowBlur = 12;

    if (door.openProgress < 0.95) {
      const shrink = door.openProgress * (door.h / 2);
      ctx.fillRect(door.x, door.y + shrink, door.w, door.h - shrink * 2);
      ctx.strokeRect(door.x, door.y + shrink, door.w, door.h - shrink * 2);
    } else {
      ctx.setLineDash([4, 6]);
      ctx.strokeRect(door.x, door.y, door.w, door.h);
    }
    ctx.restore();
  }

  // Generators
  for (const gen of state.generators) {
    ctx.save();
    const color = gen.disabled ? '#44506B' : '#FFB800';
    ctx.beginPath();
    ctx.arc(gen.x, gen.y, gen.radius, 0, Math.PI * 2);
    ctx.fillStyle = gen.disabled ? 'rgba(68, 80, 107, 0.2)' : 'rgba(255, 184, 0, 0.22)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = gen.disabled ? 0 : 14;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gen.disabled ? 'OFF' : `G:${gen.id}`, gen.x, gen.y);
    ctx.restore();
  }

  // Laser Gates
  for (const gate of state.laserGates) {
    ctx.save();
    if (gate.active) {
      ctx.strokeStyle = '#FF3B5C';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#FF3B5C';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(gate.x1, gate.y1);
      ctx.lineTo(gate.x2, gate.y2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255, 59, 92, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(gate.x1, gate.y1);
      ctx.lineTo(gate.x2, gate.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Shielded Turrets
  for (const turret of state.turrets) {
    ctx.save();
    ctx.translate(turret.x, turret.y);
    ctx.rotate(turret.angle);

    const color = turret.disabled ? '#44506B' : '#FF3B5C';
    ctx.fillStyle = turret.disabled ? 'rgba(68, 80, 107, 0.2)' : 'rgba(255, 59, 92, 0.24)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = turret.disabled ? 0 : 14;

    ctx.beginPath();
    ctx.arc(0, 0, turret.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Barrel
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(turret.radius + 8, 0);
    ctx.stroke();

    // Front energy shield arc (±75 deg)
    if (!turret.disabled) {
      ctx.beginPath();
      ctx.arc(0, 0, turret.radius + 6, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#00F0FF';
      ctx.shadowBlur = 10;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Walls
  ctx.save();
  ctx.fillStyle = '#121624';
  ctx.strokeStyle = '#2A385C';
  ctx.lineWidth = 2;
  for (const w of state.level.walls) {
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }
  ctx.restore();

  // Echo future path previews + Echo bodies
  for (const echo of state.echoes) {
    // Draw faint dotted future path from current tick onward
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = `${echo.color}44`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    const startIdx = Math.min(state.tick, echo.frames.length - 1);
    for (let i = startIdx; i < echo.frames.length; i += 4) {
      const pt = echo.frames[i];
      if (i === startIdx) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();

    const frame = getEchoFrameAt(echo, state.tick);

    // Telegraph aim-laser 15 ticks before an echo fires
    let firingSoon = false;
    for (let look = 1; look <= 15; look++) {
      const futureIdx = state.tick + look;
      if (futureIdx < echo.frames.length && echo.frames[futureIdx].fired) {
        firingSoon = true;
        break;
      }
    }
    if (firingSoon) {
      ctx.save();
      ctx.strokeStyle = `${echo.color}66`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(frame.x, frame.y);
      ctx.lineTo(frame.x + Math.cos(frame.aimAngle) * 260, frame.y + Math.sin(frame.aimAngle) * 260);
      ctx.stroke();
      ctx.restore();
    }

    drawRunner(ctx, frame.x, frame.y, 14, frame.aimAngle, echo.color, true, `E${echo.id}`);
  }

  // Projectiles
  for (const proj of state.projectiles) {
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.shadowColor = proj.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player
  const p = state.player;
  drawRunner(ctx, p.x, p.y, p.radius, p.aimAngle, '#00F0FF', false, 'YOU');

  // 2D Raycast visibility shadow mask (dims areas outside player line-of-sight)
  const blockers = [
    ...state.level.walls.slice(4),
    ...state.doors.filter((d) => !d.open)
  ];
  const visPoly = computeVisibilityPolygon({ x: p.x, y: p.y }, blockers, WORLD_WIDTH, WORLD_HEIGHT);
  if (visPoly.length > 2) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.moveTo(visPoly[0].x, visPoly[0].y);
    for (let i = 1; i < visPoly.length; i++) {
      ctx.lineTo(visPoly[i].x, visPoly[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(4, 5, 10, 0.42)';
    ctx.fill('evenodd');
    ctx.restore();
  }

  // Additive particles
  vfx.renderParticles(ctx);

  // Aim reticle
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(aimWorld.x, aimWorld.y, 8, 0, Math.PI * 2);
  ctx.moveTo(aimWorld.x - 13, aimWorld.y);
  ctx.lineTo(aimWorld.x - 5, aimWorld.y);
  ctx.moveTo(aimWorld.x + 5, aimWorld.y);
  ctx.lineTo(aimWorld.x + 13, aimWorld.y);
  ctx.moveTo(aimWorld.x, aimWorld.y - 13);
  ctx.lineTo(aimWorld.x, aimWorld.y - 5);
  ctx.moveTo(aimWorld.x, aimWorld.y + 5);
  ctx.lineTo(aimWorld.x, aimWorld.y + 13);
  ctx.stroke();
  ctx.restore();

  // Shift flash + Chromatic aberration glitch overlay
  if (state.shiftFlash > 0) {
    const f = state.shiftFlash;
    ctx.fillStyle = `rgba(0, 240, 255, ${f * 0.22})`;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // RGB split glitch bands
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const offset = f * 14;
    ctx.fillStyle = `rgba(255, 46, 151, ${f * 0.28})`;
    ctx.fillRect(offset, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.fillStyle = `rgba(0, 240, 255, ${f * 0.28})`;
    ctx.fillRect(-offset, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();
  }

  // Paradox flash overlay
  if (state.paradoxFlash > 0) {
    const pf = state.paradoxFlash;
    ctx.fillStyle = `rgba(255, 59, 92, ${pf * 0.35})`;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  // Subtle CRT scanlines
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < WORLD_HEIGHT; y += 3) {
    ctx.fillRect(0, y, WORLD_WIDTH, 1);
  }
  ctx.restore();

  ctx.restore(); // End camera shake transform

  // HUD (drawn unshaken)
  if (progress.showTitle) {
    renderTitleScreen(ctx);
    return;
  }

  renderHud(ctx, state, muted, progress);

  if (progress.showLevelSelect) {
    renderLevelSelect(ctx, state.levelIndex, progress);
  } else if (progress.victory) {
    renderVictoryOverlay(ctx, progress);
  }
}

function drawRunner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  color: string,
  isEcho: boolean,
  label: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.shadowColor = color;
  ctx.shadowBlur = isEcho ? 12 : 18;
  ctx.fillStyle = isEcho ? `${color}33` : `${color}55`;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;

  // Sleek directional chevron/circle
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Aim barrel
  ctx.beginPath();
  ctx.moveTo(radius * 0.4, 0);
  ctx.lineTo(radius + 7, 0);
  ctx.stroke();

  ctx.restore();

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - radius - 8);
  ctx.restore();
}

function renderHud(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  muted: boolean,
  progress: RunProgress
): void {
  // Top HUD bar
  ctx.save();
  ctx.fillStyle = 'rgba(9, 10, 15, 0.85)';
  ctx.fillRect(24, 24, WORLD_WIDTH - 48, 46);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, WORLD_WIDTH - 48, 46);

  // Level title
  ctx.fillStyle = '#E6F7FF';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.level.name}  (${state.levelIndex + 1}/${LEVELS.length})`, 40, 44);

  ctx.fillStyle = '#8FA3C7';
  ctx.font = '11px monospace';
  ctx.fillText(state.level.subtitle, 40, 61);

  // Timeline progress bar
  const barW = 220;
  const barH = 10;
  const barX = WORLD_WIDTH - barW - 40;
  const barY = 36;
  const ratio = state.tick / state.maxTicks;
  const timeLeft = ((state.maxTicks - state.tick) / 60).toFixed(1);

  ctx.fillStyle = '#182033';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = ratio > 0.75 ? '#FF3B5C' : '#00F0FF';
  ctx.fillRect(barX, barY, barW * (1 - ratio), barH);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.fillStyle = '#E6F7FF';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${timeLeft}s`, barX - 10, barY + 9);

  // Echo slots + run timer
  const totalSecs = Math.floor(progress.totalTicks / 60);
  const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0');
  const secs = String(totalSecs % 60).padStart(2, '0');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8FA3C7';
  ctx.fillText(
    `TIME ${mins}:${secs}   ECHOES: ${state.echoes.length}/${state.level.maxEchoes}`,
    WORLD_WIDTH - 40,
    62
  );
  ctx.restore();

  // Bottom controls hint
  ctx.save();
  ctx.fillStyle = 'rgba(143, 163, 199, 0.75)';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `[WASD] Move  [LMB] EMP  [SPACE] Dash  [SHIFT/E] Echo  [Z] Undo  [R] Reset  [TAB] Levels  [M] SFX: ${muted ? 'OFF' : 'ON'}`,
    WORLD_WIDTH / 2,
    WORLD_HEIGHT - 8
  );
  ctx.restore();

  // Status banner
  if (state.statusMessage) {
    ctx.save();
    ctx.fillStyle = 'rgba(9, 10, 15, 0.88)';
    ctx.strokeStyle = state.levelCleared ? '#7BFF4F' : '#00F0FF';
    ctx.lineWidth = 2;
    const bw = 360;
    const bh = 38;
    const bx = (WORLD_WIDTH - bw) / 2;
    const by = 84;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = state.levelCleared ? '#7BFF4F' : '#00F0FF';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.statusMessage, WORLD_WIDTH / 2, by + bh / 2);
    ctx.restore();
  }
}

export function getLevelCardRect(index: number): { x: number; y: number; w: number; h: number } {
  const cols = 2;
  const cardW = 340;
  const cardH = 62;
  const gapX = 28;
  const gapY = 14;
  const totalW = cols * cardW + gapX;
  const startX = (WORLD_WIDTH - totalW) / 2;
  const startY = 135;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: startX + col * (cardW + gapX),
    y: startY + row * (cardH + gapY),
    w: cardW,
    h: cardH
  };
}

function renderLevelSelect(
  ctx: CanvasRenderingContext2D,
  currentIndex: number,
  progress: RunProgress
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 8, 14, 0.92)';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.fillStyle = '#00F0FF';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SECTOR SELECT // ECHO SHIFT', WORLD_WIDTH / 2, 82);

  ctx.fillStyle = '#8FA3C7';
  ctx.font = '12px monospace';
  ctx.fillText('Click a sector or press [1-9, 0] to jump  •  [TAB / ESC] Close', WORLD_WIDTH / 2, 108);

  LEVELS.forEach((lvl, idx) => {
    const r = getLevelCardRect(idx);
    const isCurrent = idx === currentIndex;
    const isCleared = progress.cleared[idx];
    const best = progress.bestEchoes[idx];

    ctx.fillStyle = isCurrent ? 'rgba(0, 240, 255, 0.14)' : 'rgba(18, 22, 36, 0.9)';
    ctx.strokeStyle = isCurrent ? '#00F0FF' : isCleared ? '#7BFF4F' : '#2A385C';
    ctx.lineWidth = isCurrent ? 2 : 1.5;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    ctx.textAlign = 'left';
    ctx.fillStyle = isCleared ? '#7BFF4F' : '#E6F7FF';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(lvl.name, r.x + 16, r.y + 25);

    ctx.fillStyle = '#8FA3C7';
    ctx.font = '11px monospace';
    const echoInfo = best !== null ? `BEST: ${best} ECHO(ES)` : `MAX ECHOES: ${lvl.maxEchoes}`;
    ctx.fillText(`${isCleared ? 'CLEARED' : 'LOCKED'}  •  ${echoInfo}`, r.x + 16, r.y + 46);
  });

  ctx.restore();
}

function renderVictoryOverlay(ctx: CanvasRenderingContext2D, progress: RunProgress): void {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 8, 14, 0.92)';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const totalSecs = (progress.totalTicks / 60).toFixed(1);
  const totalEchoes = progress.bestEchoes.reduce<number>((sum, val) => sum + (val ?? 0), 0);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7BFF4F';
  ctx.shadowColor = '#7BFF4F';
  ctx.shadowBlur = 20;
  ctx.font = 'bold 36px monospace';
  ctx.fillText('ALL VAULTS BREACHED', WORLD_WIDTH / 2, 200);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#E6F7FF';
  ctx.font = '16px monospace';
  ctx.fillText(`TOTAL TIME: ${totalSecs}s   •   TOTAL ECHOES USED: ${totalEchoes}`, WORLD_WIDTH / 2, 265);

  ctx.fillStyle = '#00F0FF';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('THANKS FOR PLAYING ECHO SHIFT — GAME OFF 2026', WORLD_WIDTH / 2, 330);

  ctx.fillStyle = '#8FA3C7';
  ctx.font = '13px monospace';
  ctx.fillText('Press [ENTER] or [R] to Start New Run  •  [TAB] Level Select', WORLD_WIDTH / 2, 385);
  ctx.restore();
}

function renderTitleScreen(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 8, 14, 0.86)';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const pulse = 0.7 + 0.3 * Math.sin(performance.now() * 0.005);

  ctx.textAlign = 'center';
  // Chromatic echo title shadow
  ctx.fillStyle = 'rgba(255, 46, 151, 0.45)';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('ECHO SHIFT', WORLD_WIDTH / 2 + 4, 212);

  ctx.fillStyle = '#00F0FF';
  ctx.shadowColor = '#00F0FF';
  ctx.shadowBlur = 24;
  ctx.fillText('ECHO SHIFT', WORLD_WIDTH / 2, 210);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#FFB800';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('TACTICAL TIME-LOOP HEIST  //  GAME OFF 2026', WORLD_WIDTH / 2, 250);

  ctx.fillStyle = '#E6F7FF';
  ctx.font = '13px monospace';
  ctx.fillText('You have 8–10 seconds per timeline. Press SHIFT to lock your past self', WORLD_WIDTH / 2, 305);
  ctx.fillText('as a glowing hologram and cooperate with your own echoes across 10 vaults.', WORLD_WIDTH / 2, 328);

  ctx.fillStyle = '#8FA3C7';
  ctx.font = '12px monospace';
  ctx.fillText('[WASD] Move   •   [LMB] EMP Pulse   •   [SPACE] Dash   •   [SHIFT] Lock Echo', WORLD_WIDTH / 2, 378);

  ctx.fillStyle = `rgba(123, 255, 79, ${pulse})`;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('[ CLICK OR PRESS ENTER TO INFILTRATE ]', WORLD_WIDTH / 2, 448);
  ctx.restore();
}
