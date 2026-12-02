// Text-only DOM helper. Attributes go through setAttribute, text through textContent.
// Never parses an HTML string, so data strings cannot become markup.

export function el(tag, { attrs = {}, text } = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    node.setAttribute(name, String(value));
  }
  if (text !== undefined && text !== null) node.textContent = String(text);
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}
