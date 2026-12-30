export const step = 1 / 60;
export const names = [
  "小丑鱼",
  "柠檬鱼",
  "桃花鱼",
  "蓝倒吊",
  "金蝶鱼",
  "红鳍鱼",
  "紫牙鱼",
  "虎鲨",
  "金甲鲨",
];
export const widths = [0, 40, 54, 89, 113, 140, 172, 202, 240];
const sizes = [0, 74, 100, 126, 155, 186, 219, 268];
export const perks = {
  fins: ["疾风尾鳍", "游速提升 15%", "wind"],
  dash: ["潮汐冲刺", "冲刺冷却缩短 25%", "bolt"],
  magnet: ["漩涡吸引", "吸引附近的小鱼", "magnet"],
  pearl: ["珍珠护盾", "抵挡一次伤害", "shield"],
  heal: ["珊瑚之心", "恢复一颗爱心", "heart"],
  chain: ["捕食本能", "连吃时限延长 1 秒", "clock"],
  growth: ["生长激素", "成长速度提升 25%", "up"],
} as const;
export type Perk = keyof typeof perks;
export type Phase = "playing" | "paused" | "upgrade" | "won" | "lost";
export type Fish = {
  x: number;
  y: number;
  type: number;
  dir: number;
  speed: number;
  phase: number;
  charge: number;
};
export type Effect = {
  kind:
    | "eat"
    | "hurt"
    | "shield"
    | "dash"
    | "level"
    | "hunt"
    | "escape"
    | "win"
    | "alarm";
  x: number;
  y: number;
  value?: number;
  type?: number;
};
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(n, hi));
export class World {
  w: number;
  h: number;
  random: () => number;
  topInset = 0;
  player: { x: number; y: number };
  vx = 0;
  vy = 0;
  dir = 1;
  time = 0;
  hp = 3;
  level = 1;
  xp = 0;
  score = 0;
  combo = 0;
  streak = 0;
  bestCombo = 0;
  eaten = 0;
  cooldown = 0;
  burst = 0;
  invulnerable = 1.8;
  shield = false;
  hunt = 0;
  phase: Phase = "playing";
  fish: Fish[] = [];
  events: Effect[] = [];
  choices: Perk[] = [];
  bonuses = { fins: 0, dash: 0, magnet: 0, chain: 0, growth: 0 };
  next = 0;
  wave = 11;
  alarm: { dir: number; y: number; left: number } | null = null;

  constructor(width: number, height: number, random = Math.random) {
    this.random = random;
    this.w = width;
    this.h = height;
    this.player = { x: width / 2, y: height / 2 };
    // Place two safe schools near the starting point and keep predators at the edges.
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const f = this.spawn(i < 12 ? 1 + (i % 2) : 3 + (i % 3));
      f.dir = -side;
      f.x =
        width *
        (0.5 +
          side *
            (i < 2
              ? 0.145
              : i < 12
                ? 0.22 + random() * 0.23
                : 0.4 + random() * 0.09));
      f.y =
        height *
        (i < 2
          ? 0.5 + side * 0.04
          : 0.16 + ((i * 5) % 13) / 17 + random() * 0.04);
    }
  }
  get size() {
    return sizes[this.level];
  }
  get goal() {
    return [0, 8, 14, 20, 24, 30, 36, 1][this.level];
  }
  get dashDelay() {
    return 2.25 * Math.pow(0.75, this.bonuses.dash);
  }
  get speed() {
    return (275 + this.level * 13) * (1 + this.bonuses.fins * 0.15);
  }
  edible(type: number) {
    return type <= this.level + 1;
  }
  resize(w: number, h: number) {
    for (const e of [this.player, ...this.fish]) {
      e.x *= w / this.w;
      e.y *= h / this.h;
    }
    if (this.alarm) this.alarm.y *= h / this.h;
    this.w = w;
    this.h = h;
  }
  spawn(type: number) {
    const dir = this.random() < 0.5 ? -1 : 1;
    const f = {
      type,
      dir,
      x: dir > 0 ? -widths[type] / 2 : this.w + widths[type] / 2,
      y: this.h * (0.18 + this.random() * 0.67),
      speed: 65 + this.random() * 65 + this.level * 8,
      phase: this.random() * 6.28,
      charge: 0,
    };
    this.fish.push(f);
    return f;
  }
  emit(
    kind: Effect["kind"],
    point = this.player,
    value?: number,
    type?: number,
  ) {
    this.events.push({ kind, x: point.x, y: point.y, value, type });
  }
  dash(x: number, y: number) {
    if (this.phase !== "playing" || this.cooldown > 0) return;
    if (!x && !y) {
      x = this.dir;
    }
    const len = Math.hypot(x, y);
    this.vx = (x / len) * this.speed * 2.15;
    this.vy = (y / len) * this.speed * 2.15;
    this.burst = 0.34;
    this.cooldown = this.dashDelay;
    this.emit("dash");
  }
  choose(key: Perk) {
    if (this.phase !== "upgrade" || !this.choices.includes(key)) return;
    if (key === "heal") this.hp = Math.min(3, this.hp + 1);
    else if (key === "pearl") this.shield = true;
    else this.bonuses[key]++;
    this.phase = "playing";
    this.invulnerable = 2.25;
    this.cooldown = 0;
  }
  private grow() {
    this.level++;
    this.xp = 0;
    this.alarm = null;
    if (this.level === 7) {
      this.hunt = 12;
      this.fish = this.fish.filter((f) => f.type !== 8);
      const boss = this.spawn(8);
      boss.x = this.player.x > this.w / 2 ? 0 : this.w;
      boss.dir = boss.x === 0 ? 1 : -1;
      this.emit("hunt");
      return;
    }
    const pool = (Object.keys(perks) as Perk[]).filter((k) =>
      k === "heal"
        ? this.hp < 3
        : k === "pearl"
          ? !this.shield
          : this.bonuses[k] < 2,
    );
    this.choices = [];
    while (this.choices.length < 3)
      this.choices.push(
        pool.splice(Math.floor(this.random() * pool.length), 1)[0],
      );
    if (this.hp === 1 && !this.choices.includes("heal"))
      this.choices[2] = "heal";
    this.phase = "upgrade";
    this.emit("level");
  }
  private eat(f: Fish) {
    this.combo++;
    this.eaten++;
    this.streak = 2.6 + this.bonuses.chain;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const points = f.type === 8 ? 5000 : 10 * f.type * Math.min(this.combo, 10);
    this.score += points;
    this.emit("eat", f, points, f.type);
    if (f.type === 8) {
      this.phase = "won";
      this.emit("win");
      return;
    }
    if (this.hunt > 0) return;
    this.xp +=
      (f.type === this.level + 1 ? 1.5 : f.type < this.level - 1 ? 0.5 : 1) *
      (1 + this.bonuses.growth * 0.25);
    if (this.xp >= this.goal) this.grow();
  }
  private hurt(f: Fish) {
    if (this.invulnerable > 0 || this.burst > 0) return;
    this.invulnerable = 3;
    if (this.shield) {
      this.shield = false;
      this.emit("shield");
      return;
    }
    this.hp--;
    this.combo = 0;
    this.streak = 0;
    this.emit("hurt");
    this.vx = 400 * Math.sign(this.player.x - f.x);
    this.vy = 300 * Math.sign(this.player.y - f.y);
    if (!this.hp) this.phase = "lost";
  }
  private populate(dt: number) {
    this.next -= dt;
    if (this.next <= 0 && this.fish.length < Math.max(14, 21 - this.level)) {
      const threats = this.fish.filter((f) => !this.edible(f.type)).length;
      const threat =
        !this.hunt &&
        threats < (this.level < 4 ? 3 : 2) &&
        this.random() < 0.22 + this.level * 0.018;
      const type = threat
        ? Math.min(
            this.level === 6 ? 8 : 7,
            this.level + 2 + Math.floor(this.random() * 3),
          )
        : 1 +
          Math.floor(Math.sqrt(this.random()) * Math.min(7, this.level + 1));
      const f = this.spawn(type);
      if (!threat && this.random() < 0.23) {
        for (let i = 1; i <= 2; i++) {
          const mate = this.spawn(type);
          Object.assign(mate, f, {
            x: f.x - f.dir * widths[type] * 0.92 * i,
            y: f.y + (i === 1 ? -1 : 1) * widths[type] * 0.49,
          });
        }
      }
      this.next = 0.34 + this.random() * 0.24;
    }
    if (this.hunt) return;
    this.wave -= dt;
    if (this.wave <= 0 && !this.alarm) {
      this.alarm = {
        dir: this.player.x > this.w / 2 ? -1 : 1,
        y: Math.max(
          this.player.y,
          this.topInset + widths[this.level === 6 ? 8 : 7] * 0.35 + 14,
        ),
        left: 1.35,
      };
      this.emit("alarm");
    }
    if (this.alarm && (this.alarm.left -= dt) <= 0) {
      const f = this.spawn(this.level === 6 ? 8 : 7);
      f.dir = this.alarm.dir;
      f.x = f.dir > 0 ? -100 : this.w + 100;
      f.y = this.alarm.y;
      f.charge = 1;
      f.speed = 760;
      this.wave = 11 - this.level + this.random() * 4;
      this.alarm = null;
    }
  }
  tick(dt: number, x: number, y: number) {
    if (this.phase !== "playing") return;
    this.time += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.burst = Math.max(0, this.burst - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.streak = Math.max(0, this.streak - dt);
    if (!this.streak) this.combo = 0;
    if (this.hunt > 0 && (this.hunt -= dt) <= 0) {
      this.hunt = 0;
      this.level = 6;
      this.xp = this.goal * 0.65;
      this.fish = this.fish.filter((f) => f.type !== 8);
      this.emit("escape");
    }
    this.populate(dt);
    const p = this.player;
    if (!this.burst) {
      const speed = this.speed / Math.max(1, Math.hypot(x, y));
      this.vx += (x * speed - this.vx) * dt * 12;
      this.vy += (y * speed - this.vy) * dt * 12;
    }
    if (Math.abs(this.vx) > 12) this.dir = Math.sign(this.vx);
    p.x = clamp(
      p.x + this.vx * dt,
      this.size * 0.51,
      this.w - this.size * 0.51,
    );
    p.y = clamp(
      p.y + this.vy * dt,
      Math.max(this.h * 0.12, this.topInset + this.size * 0.4),
      this.h - Math.max(this.h * 0.08, this.size * 0.4),
    );
    for (let i = this.fish.length - 1; i >= 0; i--) {
      const f = this.fish[i],
        width = widths[f.type];
      const edible = this.edible(f.type);
      const dx = p.x - f.x,
        dy = p.y - f.y,
        dist = Math.hypot(dx, dy);
      let drift = Math.sin(this.time * 2 + f.phase) * 36;
      let speed = f.speed;
      if (f.type === 8 && this.hunt) {
        // Feint away from early close approaches. A timely dash can intercept.
        const evade =
          dist < width * 1.45 && this.hunt > 5 && this.time >= f.charge;
        if (evade) {
          f.dir = Math.sign(-dx) || 1;
          f.charge = this.time + 2.7;
        }
        speed = this.speed * (f.charge - this.time > 2.12 ? 1.38 : 0.72);
        if (f.x < width * 0.4) f.dir = 1;
        if (f.x > this.w - width * 0.4) f.dir = -1;
        drift = clamp(-dy * 1.2, -155, 155) + Math.sin(this.time * 3) * 85;
        if (f.y < this.h * 0.21) drift = 130;
        if (f.y > this.h * 0.8) drift = -130;
      } else if (f.charge) drift = 0;
      else if (!edible && dx * f.dir > 0 && dist < 410) {
        drift += clamp(dy * 0.7, -78, 78);
        speed *= 1.2;
      } else if (
        edible &&
        dist < this.size * 0.5 + 90 * this.bonuses.magnet &&
        this.bonuses.magnet
      ) {
        f.x += dx * dt * 3;
        f.y += dy * dt * 3;
      } else if (edible && dist < 150 && dx * f.dir < 0) speed *= 1.3;
      f.x += f.dir * speed * dt;
      f.y = clamp(
        f.y + drift * dt,
        Math.max(
          this.h * 0.12,
          this.topInset + width * 0.35 + (edible ? 0 : 14),
        ),
        this.h * 0.92,
      );
      if (
        (f.dir < 0 && f.x < -width * 0.6) ||
        (f.dir > 0 && f.x > this.w + width * 0.6)
      ) {
        this.fish.splice(i, 1);
        continue;
      }
      // Ellipses exclude tails and transparent fin tips. Danger gets a smaller hitbox.
      const span = (this.size + width) * (edible ? 0.42 : 0.32);
      if (Math.hypot(p.x - f.x, (p.y - f.y) * 1.58) < span) {
        if (edible) {
          this.fish.splice(i, 1);
          const level = this.level;
          this.eat(f);
          if (level !== this.level || this.phase !== "playing") break;
        } else {
          this.hurt(f);
          if (!this.hp) break;
        }
      }
    }
  }
}
