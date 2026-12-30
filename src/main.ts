import "./style.css";
import { World, names, perks, type Perk } from "./world.ts";
import { icon } from "./icons.ts";
import { enable, pop } from "./sound.ts";
import { controls } from "./controls.ts";
import { dimensions, launch } from "./scene.ts";

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const home = $("#home"),
  hud = $("#hud"),
  full = $("#full"),
  sound = $("#sound"),
  pause = $("#pause");
const modal = $<HTMLDialogElement>("dialog"),
  panel = $("#panel"),
  start = $<HTMLButtonElement>("#start");
const coarse = matchMedia("(pointer: coarse)");
let state: World | null = null;
let best = 0,
  muted = false,
  discovered = 0,
  oldBest = 0;
try {
  best = Number(localStorage.getItem("reef.best")) || 0;
  muted = localStorage.getItem("reef.muted") === "1";
  discovered = Number(localStorage.getItem("reef.book")) || 0;
} catch {}
function save() {
  try {
    localStorage.setItem("reef.best", String(best));
    localStorage.setItem("reef.muted", muted ? "1" : "0");
    localStorage.setItem("reef.book", String(discovered));
  } catch {}
}
function fx(...args: Parameters<typeof pop>) {
  if (!muted) pop(...args);
}
function toggleIcon(
  el: HTMLElement,
  key: Parameters<typeof icon>[0],
  label: string,
) {
  el.innerHTML = icon(key);
  el.title = label;
  el.ariaLabel = label;
}
function soundIcon() {
  toggleIcon(sound, muted ? "mute" : "sound", muted ? "开启音效" : "关闭音效");
}
soundIcon();
sound.onclick = () => {
  muted = !muted;
  soundIcon();
  save();
  if (!muted) {
    enable();
    fx(460, 840);
  }
  sound.blur();
};
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.hidden = true;
  }
  full.blur();
};
document.onfullscreenchange = () =>
  document.fullscreenElement
    ? toggleIcon(full, "exit", "退出全屏")
    : toggleIcon(full, "full", "全屏");
$("#cast").innerHTML = [0, 7, 2, 3, 1, 1, 1]
  .map(
    (id) =>
      '<div><img alt="" src="./fish' + id + '.webp" draggable="false"></div>',
  )
  .join("");
$("#bubbles").innerHTML = Array.from({ length: 42 }, (_, i) => {
  const d = i % 5 === 0 ? 22 + (i % 13) : 5 + (i % 11);
  return (
    '<i style="width:' +
    d +
    "px;height:" +
    d +
    "px;left:" +
    ((i * 47) % 100) +
    "%;animation-duration:" +
    (9 + (i % 12)) +
    "s;animation-delay:-" +
    ((i * 31) % 23) +
    's"></i>'
  );
}).join("");
const ctrl = controls(
  () => state,
  () => setPause(true),
);
const formatter = new Intl.NumberFormat("zh-CN");
const format = (n: number) => formatter.format(n);
function menu() {
  ctrl.reset();
  state = null;
  modal.close();
  home.hidden = false;
  hud.hidden = true;
  pause.hidden = true;
  full.hidden = !document.fullscreenEnabled;
  $("#best").textContent = format(best);
}
function begin() {
  if (!muted) enable();
  fx(260, 890, 0.27);
  ctrl.reset();
  modal.close();
  home.hidden = true;
  hud.hidden = false;
  full.hidden = true;
  pause.hidden = false;
  const { w, h } = dimensions();
  state = new World(w, h);
  oldBest = best;
  messageUntil = 0;
  $("#hint").textContent = coarse.matches
    ? "拖动控制方向，点冲刺躲开大鱼"
    : "移动鼠标或用方向键游动，点击或按空格冲刺";
  refresh(state);
}
function dialog(title: string, body: string, close = false) {
  ctrl.reset();
  panel.innerHTML =
    '<h2 id="heading">' +
    title +
    "</h2>" +
    body +
    (close
      ? '<button class="icon glass" aria-label="关闭" id="close">' +
        icon("close") +
        "</button>"
      : "");
  if (close) $("#close").onclick = () => modal.close();
  modal.showModal();
  panel.scrollTop = 0;
}
const mainButton = (text: string) =>
  '<button class="primary" id="again">' + text + "</button>";
const back = '<button class="aqua" id="back">返回主菜单</button>';
function setPause(value: boolean) {
  if (!state) return;
  ctrl.reset();
  if (value && state.phase === "playing") {
    state.phase = "paused";
    dialog(
      "已暂停",
      "<p>等级 " +
        state.level +
        "　·　已吞食 " +
        state.eaten +
        " 条</p><p>躲开红色标记的大鱼，冲刺时可以穿过它们。</p>" +
        mainButton("继续游戏") +
        back,
    );
    $("#again").onclick = () => setPause(false);
    $("#back").onclick = menu;
  } else if (!value && state.phase === "paused") {
    state.phase = "playing";
    modal.close();
    pause.blur();
  }
}
pause.onclick = () => setPause(true);
modal.oncancel = (e) => {
  if (!state) return;
  e.preventDefault();
  if (state.phase === "paused") setPause(false);
};
$("#guide").onclick = () =>
  dialog(
    "玩法说明",
    '<div class="guide"><p><strong>游动</strong>　移动鼠标、按方向键或 WASD。触屏按住任意位置拖动。</p><p><strong>捕食</strong>　碰到小鱼就能吃。连续进食可获得最高 10 倍分数，升级时选择一种能力。</p><p><strong>闪避</strong>　红色三角代表危险，红线预告鲨鱼突袭。点击海面、按空格或点冲刺可短暂无敌。按 P 或 Esc 暂停。</p><p><strong>称霸</strong>　升到 7 级，在 12 秒内吃掉金甲鲨。超时退回 6 级，重新蓄满成长条即可再战。</p></div>',
    true,
  );
$("#book").onclick = () =>
  dialog(
    "鱼类图鉴",
    "<p>已捕获 " +
      names.slice(1).filter((_, i) => discovered & (1 << (i + 1))).length +
      ' / 8 种</p><div class="grid">' +
      names
        .map(
          (name, i) =>
            '<div><img src="./fish' +
            i +
            '.webp" alt="">' +
            name +
            "<small>" +
            (i === 0
              ? "你的角色"
              : discovered & (1 << i)
                ? "已捕获"
                : "等级 " + Math.max(1, i - 1) + " 可吃") +
            "</small></div>",
        )
        .join("") +
      "</div>",
    true,
  );
function choose(w: World) {
  dialog(
    "选择进化",
    "<p>升到 " +
      w.level +
      " 级，可以吃" +
      names[w.level + 1] +
      "了！</p>" +
      w.choices
        .map((k) => {
          const [title, body, key] = perks[k];
          return (
            '<button class="choice" data-key="' +
            k +
            '">' +
            icon(key) +
            "<span>" +
            title +
            "<small>" +
            body +
            "</small></span></button>"
          );
        })
        .join(""),
  );
  panel.querySelectorAll<HTMLButtonElement>(".choice").forEach(
    (b) =>
      (b.onclick = () => {
        w.choose(b.dataset.key as Perk);
        modal.close();
        ctrl.reset();
        fx(350, 1000, 0.3);
      }),
  );
}
function finish(w: World) {
  dialog(
    w.phase === "won" ? "称霸珊瑚海！" : "本局结束",
    "<p>" +
      (w.score > oldBest ? "刷新最高分" : "本局得分") +
      '</p><div class="stat">' +
      format(w.score) +
      "</div><p>已吞食 " +
      w.eaten +
      " 条　·　最高连吃 " +
      w.bestCombo +
      " 条</p><p>等级 " +
      w.level +
      "　·　最高分 " +
      format(best) +
      "</p>" +
      mainButton("再来一局") +
      back,
  );
  $("#again").onclick = begin;
  $("#back").onclick = menu;
}
let messageUntil = 0;
function message(w: World, text: string) {
  $("#notice").textContent = text;
  messageUntil = w.time + 2;
}
let previousScore = -1,
  previousGrowth = -1;
const hearts = $("#hearts"),
  score = $("#score"),
  level = $("#level"),
  progress = $("#progress"),
  track = $("#track div"),
  combo = $("#combo");
const dash = $<HTMLButtonElement>("#dash"),
  cooldown = $("#dash b");
function write(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}
function refresh(w: World) {
  for (const event of w.events) {
    switch (event.kind) {
      case "eat":
        discovered |= 1 << event.type!;
        best = Math.max(w.score, best);
        save();
        fx(310 + (w.combo % 10) * 40, 800 + (w.combo % 10) * 60, 0.15);
        break;
      case "hurt":
        fx(195, 42, 0.35, 0.2);
        message(w, "被咬了！避开红色标记");
        break;
      case "dash":
        fx(600, 85, 0.19);
        break;
      case "alarm":
        fx(190, 330, 0.5);
        break;
      case "shield":
        fx(1400, 300, 0.22);
        message(w, "护盾抵挡了一次伤害");
        break;
      case "hunt":
        fx(200, 980, 0.45);
        message(w, "用冲刺追上金甲鲨！");
        break;
      case "escape":
        message(w, "金甲鲨逃走了，继续吃鱼再战！");
        break;
      case "level":
      case "win":
        fx(330, 1230, 0.43);
        break;
    }
  }
  w.events.length = 0;
  if (w.hp !== Number(hearts.dataset.hp)) {
    hearts.dataset.hp = String(w.hp);
    hearts.innerHTML =
      icon("heart").repeat(w.hp) +
      '<span class="empty" style="display:flex">' +
      icon("heart").repeat(3 - w.hp) +
      "</span>";
    hearts.ariaLabel = "剩余 " + w.hp + " 颗心";
  }
  if (previousScore !== w.score) {
    write(score, format(w.score));
    previousScore = w.score;
  }
  write(level, w.hunt ? "金甲鲨" : "Lv. " + w.level);
  write(
    progress,
    w.hunt ? Math.ceil(w.hunt) + " 秒" : Math.floor(w.xp) + " / " + w.goal,
  );
  const ratio = w.hunt ? w.hunt / 12 : w.xp / w.goal;
  if (previousGrowth !== ratio) {
    track.style.transform = "scaleX(" + ratio + ")";
    previousGrowth = ratio;
  }
  write(combo, w.combo >= 2 ? w.combo + " 连吃 ×" + Math.min(w.combo, 10) : "");
  if (w.time >= messageUntil) write($("#notice"), "");
  const hideHint = w.time > 5 || w.eaten > 0 || w.time < messageUntil;
  if ($("#hint").hidden !== hideHint) $("#hint").hidden = hideHint;
  if (dash.disabled !== w.cooldown > 0) dash.disabled = w.cooldown > 0;
  write(cooldown, w.cooldown > 0 ? w.cooldown.toFixed(1) + "s" : "冲刺");
  if (!modal.open) {
    if (w.phase === "upgrade") choose(w);
    if (w.phase === "lost" || w.phase === "won") finish(w);
  }
}
menu();
launch({
  world: () => state,
  input: ctrl.input,
  refresh,
  ready: (ok) => {
    start.disabled = false;
    $("#start span").textContent = ok ? "开始游戏" : "重试加载";
    start.onclick = ok ? begin : () => location.reload();
  },
});
