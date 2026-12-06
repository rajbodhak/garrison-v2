// Lets the loading screen tell the home page "you can start animating now".
export const REVEAL_EVENT = "shop:reveal";

let revealed = false;

export function markRevealed() {
  revealed = true;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(REVEAL_EVENT));
}

export function isRevealed() {
  return revealed;
}