// A small menu over a tile of the island: what can be done with it.
export interface Action { name: string; does: (() => void) | null } // null: not possible yet

export function createMenu(element: HTMLElement) {
  return {
    show(actions: Action[]) {
      element.replaceChildren(...actions.map(({ name, does }) => Object.assign(document.createElement('button'), { textContent: name, disabled: !does, onclick: does })));
      element.hidden = !actions.length;
    },
    hide() { element.hidden = true; },
    // x, y: where the tile is on the screen
    move(x: number, y: number) { element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`; },
  };
}
