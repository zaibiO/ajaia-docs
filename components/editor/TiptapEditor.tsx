"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { useCallback, useRef } from "react";

interface TiptapEditorProps {
  content: any;
  onChange: (content: any) => void;
  onSave: () => void;
  editable: boolean;
}

export function TiptapEditor({ content, onChange, onSave, editable }: TiptapEditorProps) {
  const editorRef = useRef<any>(null);
  const editor = useEditor({
    extensions: [StarterKit, Underline],
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor?.getJSON() ?? "");
    },
  });

  const handleSave = useCallback(() => {
    onSave();
  }, [onSave]);

  const handleBlur = useCallback(() => {
    onSave();
  }, [onSave]);

  const isActive = useCallback((type: string) => {
    if (!editor) return false;
    const { state } = editor;
    return state.schema.nodes[type] ? state.selection.$head.parent.type.name === type : editor.isActive(type);
  }, [editor]);

  const toggleMark = useCallback((type: string) => {
    if (!editor) return;
    editor.chain().focus().toggleMark(type).run();
  }, [editor]);

  const toggleNode = useCallback((type: string, attrs?: any) => {
    if (!editor) return;
    editor.chain().focus().toggleNode(type, attrs).run();
  }, [editor]);

  const boldActive = editor ? editor.isActive("bold") : false;
  const italicActive = editor ? editor.isActive("italic") : false;
  const underlineActive = editor ? editor.isActive("underline") : false;
  const h1Active = editor ? editor.isActive("heading", { level: 1 }) : false;
  const h2Active = editor ? editor.isActive("heading", { level: 2 }) : false;
  const bulletListActive = editor ? editor.isActive("bulletList") : false;
  const orderedListActive = editor ? editor.isActive("orderedList") : false;

  return (
    <div className="editor-wrapper">
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-zinc-200 bg-zinc-50">
        <button
          onClick={() => toggleMark("bold")}
          className={`p-2 rounded hover:bg-zinc-200 ${boldActive ? "bg-zinc-200 font-bold" : "text-zinc-600}"}`}
          title="Bold"
        >
          <strong>B</strong>
        </button>
        <button
          onClick={() => toggleMark("italic")}
          className={`p-2 rounded hover:bg-zinc-200 ${italicActive ? "bg-zinc-200 font-italic" : "text-zinc-600}"}`}
          title="Italic"
        >
          <em>I</em>
        </button>
        <button
          onClick={() => toggleMark("underline")}
          className={`p-2 rounded hover:bg-zinc-200 ${underlineActive ? "bg-zinc-200" : "text-zinc-600}"}`}
          title="Underline"
        >
          <span className="underline">U</span>
        </button>
        <div className="h-5 w-px bg-zinc-300 mx-1" />
        <button
          onClick={() => toggleNode("heading", { level: 1 })}
          className={`p-2 rounded hover:bg-zinc-200 ${h1Active ? "bg-zinc-200 text-lg font-bold" : "text-zinc-600"}`}
          title="Heading 1"
        >
          H1
        </button>
        <button
          onClick={() => toggleNode("heading", { level: 2 })}
          className={`p-2 rounded hover:bg-zinc-200 ${h2Active ? "bg-zinc-200 text-base font-bold" : "text-zinc-600"}`}
          title="Heading 2"
        >
          H2
        </button>
        <button
          onClick={() => toggleNode("bulletList")}
          className={`p-2 rounded hover:bg-zinc-200 ${bulletListActive ? "bg-zinc-200" : "text-zinc-600"}`}
          title="Bullet List"
        >
          <span>•</span> List
        </button>
        <button
          onClick={() => toggleNode("orderedList")}
          className={`p-2 rounded hover:bg-zinc-200 ${orderedListActive ? "bg-zinc-200" : "text-zinc-600"}`}
          title="Ordered List"
        >
          <span>1.</span> List
        </button>
      </div>
      <EditorContent
        editor={editor}
        onBlur={handleBlur}
        className="min-h-[400px] p-4 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-500"
      />
      <button
        onClick={handleSave}
        className="mt-3 px-4 py-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Save
      </button>
    </div>
  );}
