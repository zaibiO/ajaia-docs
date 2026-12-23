/// <reference types="@testing-library/jest-dom/vitest" />

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { TiptapEditor } from "../components/editor/TiptapEditor";

describe("TiptapEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders editor with initial content", () => {
    const onChange = vi.fn();
    const onSave = vi.fn();

    render(
      <TiptapEditor
        content={{ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }] }}
        onChange={onChange}
        onSave={onSave}
        editable
      />
    );

    expect(document.body.textContent).toContain("Hello");
    expect(document.body.textContent).toContain("Save");
  });

  it("renders toolbar buttons", () => {
    const onChange = vi.fn();
    const onSave = vi.fn();

    render(
      <TiptapEditor
        content={{ type: "doc", content: [] }}
        onChange={onChange}
        onSave={onSave}
        editable
      />
    );

    expect(document.body.textContent).toContain("B");
    expect(document.body.textContent).toContain("I");
    expect(document.body.textContent).toContain("U");
    expect(document.body.textContent).toContain("H1");
    expect(document.body.textContent).toContain("H2");
    expect(document.body.textContent).toContain("List");
  });
});