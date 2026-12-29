export type Controller = {
  enter(): void;
  aim(x: number, y: number): void;
  advance(direction: number, manual?: boolean): void;
  still(value: boolean): void;
  dispose(): void;
};
export function mount(root: HTMLElement, options: { base: string }): Controller;
