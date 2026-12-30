import test from "node:test";
import assert from "node:assert/strict";
import { World, step } from "../src/world.ts";
function fixture() {
  const world = new World(1152, 720, () => 0.5);
  world.fish = [];
  world.invulnerable = 0;
  return world;
}
function contact(w, type) {
  const f = w.spawn(type);
  f.x = w.player.x;
  f.y = w.player.y;
  w.tick(step, 0, 0);
}
test("连吃加分，错过窗口清零", () => {
  const w = fixture();
  contact(w, 1);
  const first = w.score;
  contact(w, 2);
  assert.equal(w.combo, 2);
  assert.ok(w.score > first * 2);
  for (let i = 0; i < 240; i++) w.tick(step, 0, 0);
  assert.equal(w.combo, 0);
});
test("冲刺能穿过威胁，消耗冷却", () => {
  const w = fixture();
  w.dash(1, 0);
  contact(w, 3);
  assert.equal(w.hp, 3);
  assert.ok(w.cooldown > 0);
  w.dash(-1, 0);
  assert.ok(w.vx > 0);
});
test("重叠威胁只伤一次，三次受伤后结束并冻结", () => {
  const w = fixture();
  contact(w, 3);
  contact(w, 4);
  assert.equal(w.hp, 2);
  w.invulnerable = 0;
  contact(w, 4);
  w.invulnerable = 0;
  contact(w, 5);
  assert.equal(w.phase, "lost");
  const time = w.time;
  contact(w, 1);
  assert.equal(w.time, time);
});
test("进化期间冻结，选择后解锁下一种猎物，满级需吃掉霸主", () => {
  const w = fixture();
  for (let level = 1; level <= 6; level++) {
    assert.equal(w.level, level);
    w.xp = w.goal - 1;
    contact(w, level + 1);
    if (level === 6) break;
    assert.equal(w.phase, "upgrade");
    const t = w.time;
    w.tick(step, 1, 0);
    assert.equal(w.time, t);
    assert.equal(new Set(w.choices).size, 3);
    w.choose(w.choices[0]);
    assert.equal(w.phase, "playing");
  }
  assert.equal(w.level, 7);
  assert.ok(w.fish.some((f) => f.type === 8));
  contact(w, 8);
  assert.equal(w.phase, "won");
});
test("霸主逃脱后能重新积攒成长值", () => {
  const w = fixture();
  w.level = 6;
  w.xp = w.goal - 1;
  contact(w, 6);
  w.hunt = 0.001;
  w.tick(step, 0, 0);
  assert.equal(w.level, 6);
  assert.ok(w.xp > 0 && w.xp < w.goal);
  assert.ok(!w.fish.some((f) => f.type === 8));
});
test("旋转屏幕后保持相对位置，护盾抵消一次伤害", () => {
  const w = fixture();
  w.resize(720, 1152);
  assert.equal(w.player.x, 360);
  assert.equal(w.player.y, 576);
  w.shield = true;
  contact(w, 4);
  assert.equal(w.hp, 3);
  assert.equal(w.shield, false);
});
test("一颗心升级时一定可以恢复生命", () => {
  const w = fixture();
  w.hp = 1;
  w.xp = w.goal - 1;
  contact(w, 1);
  assert.ok(w.choices.includes("heal"));
  w.choose("heal");
  assert.equal(w.hp, 2);
});
test("六级时突袭者为金甲鲨，保留闪避压力", () => {
  const w = fixture();
  w.level = 6;
  w.wave = 0;
  w.tick(step, 0, 0);
  assert.ok(w.alarm);
  for (let i = 0; i < 82; i++) w.tick(step, 0, 0);
  assert.ok(w.fish.some((f) => f.type === 8 && f.charge && !w.edible(f.type)));
});
test("暂停期间冲刺和移动均无效", () => {
  const w = fixture();
  w.phase = "paused";
  w.dash(1, 0);
  w.tick(step, 1, 1);
  assert.equal(w.cooldown, 0);
  assert.equal(w.time, 0);
});
