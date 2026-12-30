import Phaser from "phaser";
import { World, step, widths, names, clamp, type Fish } from "./world.ts";
export function dimensions() {
  const s = Math.min(innerHeight / 720, innerWidth / 525);
  return { w: innerWidth / s, h: innerHeight / s, s };
}
export type Bridge = {
  world: () => World | null;
  input: () => number[];
  refresh: (w: World) => void;
  ready: (ok: boolean) => void;
};
export function launch(ui: Bridge) {
  let failed = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  class Reef extends Phaser.Scene {
    player!: Phaser.GameObjects.Image;
    lines!: Phaser.GameObjects.Graphics;
    sprites = new Map<Fish, Phaser.GameObjects.Image>();
    effects: Phaser.GameObjects.Text[] = [];
    elapsed = 0;
    bite = 0;
    trail: { x: number; y: number; t: number }[] = [];
    current: World | null = null;
    preload() {
      this.load.on("loaderror", () => {
        failed = true;
      });
      names.forEach((_, i) =>
        this.load.image("fish" + i, "./fish" + i + ".webp"),
      );
    }
    create() {
      this.lines = this.add.graphics().setDepth(1);
      this.player = this.add.image(0, 0, "fish0").setDepth(2).setVisible(false);
      this.scale.on("resize", () => {
        const { w, h } = dimensions();
        ui.world()?.resize(w, h);
      });
      ui.ready(!failed);
    }
    update(_: number, ms: number) {
      const world = ui.world();
      if (this.current !== world) {
        for (const sprite of this.sprites.values()) sprite.destroy();
        this.sprites.clear();
        this.effects.forEach((e) => e.destroy());
        this.effects = [];
        this.player.visible = !!world;
        this.lines.clear();
        this.trail = [];
        this.current = world;
        this.elapsed = 0;
        this.bite = 0;
      }
      if (!world) return;
      const w = world;
      const { s } = dimensions();
      // Reserve space for both HUD rows on narrow screens.
      const compact = innerWidth <= 690 && innerHeight >= innerWidth;
      w.topInset =
        (compact
          ? 108
          : innerHeight <= 540
            ? 56
            : Math.max(66, innerHeight * 0.035 + 52)) / s;
      this.elapsed += Math.min(ms / 1000, 0.1);
      const [x, y] = ui.input();
      while (this.elapsed >= step) {
        w.tick(step, x, y);
        this.elapsed -= step;
      }
      for (const e of w.events) {
        if (e.kind === "eat") {
          this.bite = w.time + 0.18;
          const label = this.add
            .text(e.x * s, e.y * s, "+" + e.value, {
              fontFamily: "Arial",
              fontSize: Math.round(clamp(s * 24, 17, 34)),
              fontStyle: "bold",
              stroke: "#023978",
              strokeThickness: 4,
              color: "#fff576",
            })
            .setOrigin(0.5)
            .setDepth(5)
            .setResolution(2);
          this.effects.push(label);
          this.tweens.add({
            targets: label,
            alpha: 0,
            y: label.y - (reduced.matches ? 0 : 55),
            duration: 700,
            ease: "Quad.easeIn",
            onComplete: () => {
              label.destroy();
              this.effects = this.effects.filter((item) => item !== label);
            },
          });
        }
        if (e.kind === "hurt" && !reduced.matches)
          this.cameras.main.flash(170, 255, 60, 85);
      }
      ui.refresh(w);
      const g = this.lines;
      g.clear();
      for (const [fish, sprite] of this.sprites) {
        if (!w.fish.includes(fish)) {
          sprite.destroy();
          this.sprites.delete(fish);
        }
      }
      if (w.alarm) {
        const y = w.alarm.y * s;
        const right = w.alarm.dir < 0;
        g.fillStyle(0xff3857, 0.14 + 0.09 * Math.sin(w.time * 18)).fillRect(
          0,
          y - 45 * s,
          innerWidth,
          90 * s,
        );
        g.lineStyle(2, 0xff7682, 0.9);
        for (let i = 0; i < innerWidth; i += 26)
          for (const h of [-45, 45])
            g.lineBetween(i, y + h * s, i + 16, y + h * s);
        for (let i = 0; i < 3; i++) {
          const a = right ? innerWidth - 20 - i * 16 : 20 + i * 16;
          g.lineStyle(5, 0xffdfaf, 1);
          g.lineBetween(a, y - 12, a + w.alarm.dir * 9, y);
          g.lineBetween(a, y + 12, a + w.alarm.dir * 9, y);
        }
      }
      const p = w.player;
      for (const f of w.fish) {
        let image = this.sprites.get(f);
        if (!image) {
          image = this.add.image(0, 0, "fish" + f.type);
          this.sprites.set(f, image);
        }
        const width = widths[f.type] * s;
        const wave = reduced.matches ? 0 : Math.sin(w.time * 8 + f.phase);
        image
          .setPosition(f.x * s, f.y * s)
          .setFlipX(f.dir > 0)
          .setScale(
            (width / image.width) * (1 + 0.025 * wave),
            width / image.width,
          )
          .setRotation(wave * 0.034);
        if (!w.edible(f.type)) {
          const x = f.x * s,
            y = f.y * s - image.displayHeight * 0.5 - 9;
          const size = clamp(s * 9, 7, 13);
          g.fillStyle(0x85092b, 0.8).fillTriangle(
            x - size - 1,
            y - size * 0.65,
            x + size + 1,
            y - size * 0.65,
            x,
            y + size + 2,
          );
          g.fillStyle(0xff3957).fillTriangle(
            x - size,
            y - size * 0.8,
            x + size,
            y - size * 0.8,
            x,
            y + size,
          );
          g.lineStyle(1.5, 0xffefff);
          g.strokeTriangle(
            x - size,
            y - size * 0.8,
            x + size,
            y - size * 0.8,
            x,
            y + size,
          );
        }
      }
      const r = w.size * s * 0.5;
      const px = p.x * s,
        py = p.y * s;
      if (w.shield || w.invulnerable || w.burst) {
        g.fillStyle(0x70f7ff, 0.18).fillCircle(px, py, r * 1.12);
        g.lineStyle(2, w.shield ? 0xffdf39 : 0xcdffff, 0.87).strokeCircle(
          px,
          py,
          r * 1.12,
        );
      }
      if (w.phase === "playing" && !reduced.matches) {
        if (!this.trail.length || w.time - this.trail.at(-1)!.t > 0.035) {
          this.trail.push({ x: px - w.dir * r * 0.8, y: py, t: w.time });
        }
        this.trail = this.trail.filter((point) => w.time - point.t < 0.44);
        for (const point of this.trail) {
          const a = 1 - (w.time - point.t) / 0.44;
          g.fillStyle(0xa6ffff, a * 0.7).fillCircle(
            point.x,
            point.y - (1 - a) * 21,
            Math.max(1, a * r * (w.burst ? 0.5 : 0.13)),
          );
        }
      }
      const scale =
        ((r * 2) / this.player.width) *
        (1 + Math.max(0, this.bite - w.time) * 0.65);
      this.player
        .setPosition(px, py)
        .setFlipX(w.dir > 0)
        .setScale(
          scale * (1 + (reduced.matches ? 0 : Math.sin(w.time * 10) * 0.035)),
          scale,
        )
        .setRotation(clamp(w.vy * 0.0012 * w.dir, -0.48, 0.48));
      const marker = Math.max(5, py - r - 13);
      g.fillStyle(0xffed55).fillTriangle(
        px - 7,
        marker,
        px + 7,
        marker,
        px,
        marker + 9,
      );
    }
  }
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "sea",
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    input: { mouse: false, touch: false, keyboard: false },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: innerWidth,
      height: innerHeight,
    },
    scene: Reef,
  });
}
