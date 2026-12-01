import { StageConfig } from "./stages";
import {
  ArenaHazard,
  BossEnemy,
  CollectibleItem,
  Enemy,
  ShopPad,
} from "./types";

export function drawStageBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  _stage: StageConfig,
  _timeSec: number
) {
  ctx.clearRect(0, 0, W, H);
}

export function drawHazard(ctx: CanvasRenderingContext2D, h: ArenaHazard) {
  ctx.save();
  ctx.translate(h.x, h.y);

  if (h.type === "asteroid") {
    ctx.rotate(h.angle);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.8)";
    ctx.fillStyle = "rgba(30, 41, 59, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const pts = 7;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const r = h.radius * (i % 2 === 0 ? 1 : 0.72);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.type === "volatile_mine") {
    const glow = 0.5 + 0.5 * Math.sin(h.pulse);
    ctx.rotate(h.angle);
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.65 + glow * 0.35})`;
    ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, h.radius * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * h.radius * 0.78, Math.sin(a) * h.radius * 0.78);
      ctx.lineTo(Math.cos(a) * h.radius * 1.15, Math.sin(a) * h.radius * 1.15);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 4 + glow * 2, 0, Math.PI * 2);
    ctx.fillStyle = "#f97316";
    ctx.fill();
  } else if (h.type === "cryo_crystal") {
    ctx.rotate(h.angle);
    ctx.strokeStyle = "#67e8f9";
    ctx.fillStyle = "rgba(103, 232, 249, 0.16)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -h.radius);
    ctx.lineTo(h.radius * 0.68, -h.radius * 0.2);
    ctx.lineTo(h.radius * 0.48, h.radius);
    ctx.lineTo(-h.radius * 0.48, h.radius);
    ctx.lineTo(-h.radius * 0.68, -h.radius * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (h.type === "sentry_node") {
    if (h.firingTelegraph > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(244, 63, 94, 0.55)";
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(h.targetAngle) * 900, Math.sin(h.targetAngle) * 900);
      ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(h.angle);
    ctx.strokeStyle = "#fb7185";
    ctx.fillStyle = "rgba(244, 63, 94, 0.18)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * h.radius;
      const py = Math.sin(a) * h.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = h.firingTelegraph > 0 ? "#ef4444" : "#fda4af";
    ctx.fill();
  } else if (h.type === "gravity_well") {
    const r = h.radius;
    ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.85 + Math.sin(h.pulse) * 0.12), 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 6]);
    ctx.rotate(h.pulse * 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#c084fc";
    ctx.fill();
  }

  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
  const { x, y, size, kind, strokeColor } = enemy;
  ctx.save();
  ctx.translate(x, y);

  if (kind === "rail_sniper" && enemy.telegraphTimer > 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(248, 113, 113, 0.65)";
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(enemy.aimAngle) * 750, Math.sin(enemy.aimAngle) * 750);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();

  if (kind === "scout" || kind === "mini_splitter") {
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.8, 0);
    ctx.lineTo(0, size * 0.7);
    ctx.lineTo(-size * 0.8, 0);
    ctx.closePath();
  } else if (kind === "fighter") {
    ctx.moveTo(0, -size * 0.8);
    ctx.lineTo(size * 0.9, -size * 0.3);
    ctx.lineTo(size * 0.6, size * 0.8);
    ctx.lineTo(-size * 0.6, size * 0.8);
    ctx.lineTo(-size * 0.9, -size * 0.3);
    ctx.closePath();
    ctx.moveTo(-size * 0.9, -size * 0.3);
    ctx.lineTo(size * 0.9, -size * 0.3);
  } else if (kind === "heavy" || kind === "aegis_carrier") {
    ctx.moveTo(0, -size * 1.1);
    ctx.lineTo(size * 0.95, -size * 0.1);
    ctx.lineTo(size * 0.65, size * 0.9);
    ctx.lineTo(-size * 0.65, size * 0.9);
    ctx.lineTo(-size * 0.95, -size * 0.1);
    ctx.closePath();
  } else if (kind === "ember_bomber") {
    ctx.moveTo(0, size * 1.05);
    ctx.lineTo(size * 0.85, -size * 0.65);
    ctx.lineTo(0, -size * 0.25);
    ctx.lineTo(-size * 0.85, -size * 0.65);
    ctx.closePath();
  } else if (kind === "splitter") {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * size;
      const py = Math.sin(a) * size;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size);
  } else if (kind === "cryo_prism") {
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.9, 0);
    ctx.lineTo(size * 0.45, size);
    ctx.lineTo(-size * 0.45, size);
    ctx.lineTo(-size * 0.9, 0);
    ctx.closePath();
  } else if (kind === "rail_sniper") {
    ctx.moveTo(0, size * 1.2);
    ctx.lineTo(size * 0.48, -size * 0.9);
    ctx.lineTo(0, -size * 0.45);
    ctx.lineTo(-size * 0.48, -size * 0.9);
    ctx.closePath();
  } else if (kind === "void_shifter") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? size * 1.05 : size * 0.48;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  ctx.stroke();

  if (kind === "cryo_prism") {
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.25, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossEnemy,
  W: number
) {
  ctx.save();
  ctx.translate(boss.x, boss.y);

  // Telegraph laser beam before firing
  if (boss.telegraphTimer > 0) {
    ctx.save();
    ctx.strokeStyle =
      boss.archetype === "glacial_colossus"
        ? "rgba(103, 232, 249, 0.7)"
        : "rgba(239, 68, 68, 0.7)";
    ctx.lineWidth = boss.telegraphTimer < 14 ? 4 : 1.8;
    ctx.setLineDash(boss.telegraphTimer < 14 ? [] : [8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(
      Math.cos(boss.telegraphAngle) * 1100,
      20 + Math.sin(boss.telegraphAngle) * 1100
    );
    ctx.stroke();
    ctx.restore();
  }

  const primaryColor =
    boss.archetype === "sentinel_overseer"
      ? "#38bdf8"
      : boss.archetype === "pyre_weaver"
      ? "#fb923c"
      : boss.archetype === "glacial_colossus"
      ? "#67e8f9"
      : boss.archetype === "tri_eye_architect"
      ? "#c084fc"
      : boss.archetype === "vault_warden"
      ? "#fbbf24"
      : "#f87171";

  if (boss.archetype === "pyre_weaver") {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + boss.pulse * 0.015;
      const r = i % 2 === 0 ? 78 : 66;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#160d0b";
    ctx.fill();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 18 + Math.sin(boss.pulse * 0.15) * 3, 0, Math.PI * 2);
    ctx.fillStyle = boss.phase >= 2 ? "#ef4444" : "#f97316";
    ctx.fill();
  } else if (boss.archetype === "glacial_colossus") {
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(74, -14);
    ctx.lineTo(86, 22);
    ctx.lineTo(36, 44);
    ctx.lineTo(-36, 44);
    ctx.lineTo(-86, 22);
    ctx.lineTo(-74, -14);
    ctx.closePath();
    ctx.fillStyle = "#0b1320";
    ctx.fill();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    if (boss.shieldAngles) {
      for (const sa of boss.shieldAngles) {
        ctx.beginPath();
        ctx.arc(0, 0, 102, sa - 0.42, sa + 0.42);
        ctx.strokeStyle = "#a5f3fc";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    ctx.beginPath();
    ctx.arc(0, 4, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#22d3ee";
    ctx.fill();
  } else if (boss.archetype === "tri_eye_architect") {
    // Central Kolmisilma-inspired core
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - boss.pulse * 0.02;
      const r = i % 2 === 0 ? 74 : 48;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#120a1f";
    ctx.fill();
    ctx.strokeStyle = boss.phase === 3 ? "#f43f5e" : primaryColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Three eyes inside the core
    const eyeOffsets = [
      [-18, -10],
      [18, -10],
      [0, 18],
    ];
    for (const [ex, ey] of eyeOffsets) {
      ctx.beginPath();
      ctx.arc(ex, ey, 8, 0, Math.PI * 2);
      ctx.fillStyle = boss.phase === 3 ? "#fb7185" : "#e879f9";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, ey, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }

    // Orbiting relic shield orbs
    if (boss.orbs) {
      for (const orb of boss.orbs) {
        if (orb.health <= 0) continue;
        const ox = Math.cos(orb.angle) * orb.dist;
        const oy = Math.sin(orb.angle) * orb.dist;
        ctx.beginPath();
        ctx.arc(ox, oy, 13, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(192, 132, 252, 0.3)";
        ctx.fill();
        ctx.strokeStyle = "#f0abfc";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (boss.archetype === "vault_warden") {
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(54, 0);
    ctx.lineTo(34, 34);
    ctx.lineTo(-34, 34);
    ctx.lineTo(-54, 0);
    ctx.closePath();
    ctx.fillStyle = "#19150b";
    ctx.fill();
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
  } else {
    // Sentinel Overseer & Aegis Dreadnought silhouettes
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(40, -18);
    ctx.lineTo(82, 0);
    ctx.lineTo(92, 22);
    ctx.lineTo(80, 32);
    ctx.lineTo(45, 26);
    ctx.lineTo(30, 42);
    ctx.lineTo(15, 36);
    ctx.lineTo(0, 48);
    ctx.lineTo(-15, 36);
    ctx.lineTo(-30, 42);
    ctx.lineTo(-45, 26);
    ctx.lineTo(-80, 32);
    ctx.lineTo(-92, 22);
    ctx.lineTo(-82, 0);
    ctx.lineTo(-40, -18);
    ctx.closePath();
    ctx.fillStyle = "#121216";
    ctx.fill();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 8, 12, 0, Math.PI * 2);
    ctx.fillStyle = boss.phase >= 2 ? "#ef4444" : primaryColor;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 8, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    const flameLen = 14 + Math.random() * 8;
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-20, 38);
    ctx.lineTo(-20, 38 + flameLen);
    ctx.moveTo(20, 38);
    ctx.lineTo(20, 38 + flameLen);
    ctx.stroke();
  }

  ctx.restore();

  // Boss HP Bar
  const barW = Math.min(W * 0.56, 520);
  const barH = 13;
  const barX = (W - barW) * 0.5;
  const barY = 66;
  const hpPercent = Math.max(0, boss.health / boss.maxHealth);

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 1.5;
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.fillStyle = boss.phase >= 2 ? "#ef4444" : primaryColor;
  ctx.fillRect(barX + 2, barY + 2, (barW - 4) * hpPercent, barH - 4);

  ctx.font = "bold 11px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  const phaseTag = boss.phase > 1 ? ` • PHASE ${boss.phase}` : "";
  ctx.fillText(
    `${boss.name}${phaseTag}  (${Math.max(0, Math.ceil(boss.health))} / ${boss.maxHealth})`,
    W * 0.5,
    barY - 5
  );
  ctx.restore();
}

export function drawCollectible(
  ctx: CanvasRenderingContext2D,
  item: CollectibleItem
) {
  ctx.save();
  ctx.translate(item.x, item.y);
  const bob = Math.sin(item.pulse) * 3;
  ctx.translate(0, bob);

  if (item.type === "green_gem") {
    ctx.strokeStyle = "#22c55e";
    ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -item.size * 1.3);
    ctx.lineTo(item.size * 0.9, 0);
    ctx.lineTo(0, item.size * 1.3);
    ctx.lineTo(-item.size * 0.9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-item.size * 0.9, 0);
    ctx.lineTo(item.size * 0.9, 0);
    ctx.stroke();
  } else if (item.type === "purple_gem") {
    ctx.strokeStyle = "#c084fc";
    ctx.fillStyle = "rgba(192, 132, 252, 0.3)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * item.size;
      const py = Math.sin(a) * item.size;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, item.size * 0.45, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#fbbf24";
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, 14);
    ctx.moveTo(0, 7);
    ctx.lineTo(5, 7);
    ctx.moveTo(0, 11);
    ctx.lineTo(4, 11);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawShopPad(
  ctx: CanvasRenderingContext2D,
  pad: ShopPad,
  isHovered: boolean,
  subText: string,
  isAffordable: boolean
) {
  ctx.save();
  ctx.translate(pad.x, pad.y);

  ctx.beginPath();
  ctx.arc(0, 0, pad.radius, 0, Math.PI * 2);
  ctx.strokeStyle = isHovered ? pad.color : "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = isHovered ? 2.5 : 1.2;
  ctx.fillStyle = isHovered
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(0, 0, 0, 0.42)";
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, pad.radius * 0.8, 0, Math.PI * 2);
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = isHovered ? pad.color : "rgba(255, 255, 255, 0.15)";
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = "bold 10px monospace";
  ctx.fillStyle = pad.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(pad.title, 0, -14);

  ctx.font = "10px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(subText, 0, 2);

  ctx.font = "bold 10px monospace";
  ctx.fillStyle = isAffordable ? "#34d399" : "#f87171";
  ctx.fillText(pad.cost > 0 ? `${pad.cost} PTS` : "SHOOT TO WARP", 0, 18);

  if (isHovered) {
    ctx.font = "bold 10px monospace";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("SHOOT TO ACTIVATE", 0, pad.radius + 16);
  }

  ctx.restore();
}
