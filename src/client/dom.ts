export function requireElement(root: ParentNode, selector: string): HTMLElement;
export function requireElement<T extends Element>(root: ParentNode, selector: string, type: new () => T): T;
export function requireElement(root: ParentNode, selector: string, type: new () => Element = HTMLElement): Element {
  const element = root.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`Expected ${type.name} at ${selector}`);
  return element;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}
