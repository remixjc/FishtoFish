import { dimensions } from "./scene.ts";
import type { World } from "./world.ts";
export function controls(world: () => World | null, pause: () => void) {
  const keys = new Set<string>();
  let pointer = -1,
    active = false,
    tx = 0,
    ty = 0,
    ox = 0,
    oy = 0;
  const stick = document.querySelector<HTMLElement>("#joystick")!;
  const knob = stick.firstElementChild as HTMLElement;
  const sea = document.querySelector<HTMLElement>("#sea")!;
  const playing = () => world()?.phase === "playing";
  function reset() {
    active = false;
    pointer = -1;
    stick.hidden = true;
    keys.clear();
  }
  function input() {
    const w = world();
    const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    if (keys.size)
      return [
        key("ArrowRight", "KeyD") - key("ArrowLeft", "KeyA"),
        key("ArrowDown", "KeyS") - key("ArrowUp", "KeyW"),
      ];
    if (!w || !active) return [0, 0];
    if (pointer !== -1) return [(tx - ox) / 40, (ty - oy) / 40];
    const { s } = dimensions();
    const dx = tx / s - w.player.x,
      dy = ty / s - w.player.y;
    return Math.hypot(dx, dy) < 5 ? [0, 0] : [dx / 60, dy / 60];
  }
  function dash() {
    if (!playing()) return;
    const [x, y] = input();
    world()!.dash(x, y);
  }
  const button = document.querySelector<HTMLButtonElement>("#dash")!;
  button.onpointerdown = (e) => {
    if (e.pointerType === "touch") dash();
  };
  button.onclick = dash;
  window.addEventListener("keydown", (e) => {
    if (!playing()) return;
    if (e.code === "Escape" || e.code === "KeyP") {
      e.preventDefault();
      pause();
      return;
    }
    if (
      e.code === "Space" &&
      !(
        e.target instanceof HTMLButtonElement &&
        e.target.matches(":focus-visible")
      )
    ) {
      e.preventDefault();
      if (!e.repeat) dash();
    }
    if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) {
      keys.add(e.code);
      active = false;
      e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  sea.onpointerdown = (e) => {
    if (!playing()) return;
    if (e.pointerType === "mouse") {
      tx = e.clientX;
      ty = e.clientY;
      active = true;
      dash();
      return;
    }
    if (pointer !== -1) return;
    pointer = e.pointerId;
    sea.setPointerCapture(pointer);
    ox = tx = e.clientX;
    oy = ty = e.clientY;
    active = true;
    stick.hidden = false;
    stick.style.left = ox + "px";
    stick.style.top = oy + "px";
    knob.style.transform = "";
  };
  sea.onpointermove = (e) => {
    if (!playing()) return;
    if (e.pointerType === "mouse" && pointer === -1) {
      tx = e.clientX;
      ty = e.clientY;
      active = true;
    } else if (pointer === e.pointerId) {
      tx = e.clientX;
      ty = e.clientY;
      const f = Math.max(1, Math.hypot(tx - ox, ty - oy) / 40);
      knob.style.transform =
        "translate(" + (tx - ox) / f + "px," + (ty - oy) / f + "px)";
    }
  };
  sea.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) reset();
  };
  window.addEventListener("blur", () => {
    if (playing()) pause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing()) pause();
  });
  return { reset, input };
}
