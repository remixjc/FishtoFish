const shapes = {
  cup: '<path fill="#ffc327" stroke="#fff294" d="M8 5H2q0 8 7 8M16 5h6q0 8-7 8"/><path fill="#ffca25" stroke="#fff5a3" d="M6 3h12q0 12-6 12T6 3zm6 12v4m-4 2h8"/><path stroke="white" d="M9 6v2"/>',
  play: '<path fill="currentColor" d="M6 4q0-2 2.2-.9L21 11q1.4 1-.2 2L8 21q-2 1-2-1z"/>',
  pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  exit: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5M9 20v-5H4"/>',
  sound:
    '<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3Z"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  mute: '<path fill="currentColor" d="M3 9h4l5-5v16l-5-5H3Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.25q-2 1.1-2 2.2m0 3.1v.2"/>',
  book: '<path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zm10 1v14"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  heart:
    '<path fill="#ff4b62" stroke="#fff0df" stroke-width="1.4" d="M12 21C-9 8 6-2 12 6c6-8 21 2 0 15Z"/><path stroke="#fff" d="M6 9q0-1 1-1.5"/>',
  bolt: '<path fill="#ffdf38" stroke="#fff4ba" d="M14 2 3 14h8l-1 8 11-13h-8Z"/>',
  shield: '<path d="M12 2 3 6q0 12 9 16 9-4 9-16zM9 12l2 2 4-5"/>',
  wind: '<path d="M3 8h10a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3"/>',
  up: '<path d="m4 12 8-8 8 8M4 20l8-8 8 8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
  magnet:
    '<path d="M3 4h6v9a3 3 0 1 0 6 0V4h6v9a9 9 0 1 1-18 0zm0 5h6m6 0h6"/>',
};
export function icon(name: keyof typeof shapes) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
    shapes[name] +
    "</svg>"
  );
}
document
  .querySelectorAll<HTMLElement>("[data-icon]")
  .forEach(
    (el) => (el.outerHTML = icon(el.dataset.icon as keyof typeof shapes)),
  );
