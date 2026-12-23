import { JSDOM } from "jsdom";

function nodeToTiptap(node: any): any {
  if (node.nodeType === 3) { // TEXT_NODE
    const text = node.textContent;
    if (!text) return null;
    return { type: "text", text };
  }

  if (node.nodeType !== 1) return null; // ELEMENT_NODE

  const el: any = node;
  const tag = el.tagName?.toLowerCase?.();

  const marks: any[] = [];
  if (el.tagName === "STRONG" || el.tagName === "B") marks.push({ type: "bold" });
  if (el.tagName === "EM" || el.tagName === "I") marks.push({ type: "italic" });
  if (el.tagName === "U") marks.push({ type: "underline" });

  const children = Array.from(el.childNodes || [])
    .map((child: any) => nodeToTiptap(child))
    .filter(Boolean);

  switch (tag) {
    case "p":
      return { type: "paragraph", content: children, ...(marks.length ? { marks } : {}) };
    case "h1":
      return { type: "heading", attrs: { level: 1 }, content: children, ...(marks.length ? { marks } : {}) };
    case "h2":
      return { type: "heading", attrs: { level: 2 }, content: children, ...(marks.length ? { marks } : {}) };
    case "h3":
      return { type: "heading", attrs: { level: 3 }, content: children, ...(marks.length ? { marks } : {}) };
    case "ul":
      return { type: "bulletList", content: children };
    case "ol":
      return { type: "orderedList", content: children };
    case "li":
      return { type: "listItem", content: children };
    case "br":
      return { type: "hardBreak" };
    case "div":
    case "section":
    case "article":
      return children.length === 1
        ? children[0]
        : { type: "paragraph", content: children };
    case "span":
    case "strong":
    case "b":
    case "em":
    case "i":
    case "u":
      if (marks.length > 0) {
        return children.map((child: any) => ({
          ...child,
          marks: [...(child.marks || []), ...marks],
        }));
      }
      return children.length === 1 ? children[0] : { type: "paragraph", content: children };
    default:
      return children.length === 1 ? children[0] : { type: "paragraph", content: children };
  }
}

export function htmlToTiptapJSON(html: string): any {
  const dom = new JSDOM(html);
  const body: any = dom.window.document.body;
  const children = Array.from(body.childNodes || [])
    .map((child: any) => nodeToTiptap(child))
    .filter(Boolean);
  return { type: "doc", content: children };
}

export function textToTiptapJSON(text: string): any {
  const paragraphs = text.split(/\n\n+/).filter((block: string) => block.length > 0);
  return {
    type: "doc",
    content: paragraphs.map((block: string) => ({
      type: "paragraph",
      content: [{ type: "text", text: block }],
    })),
  };
}