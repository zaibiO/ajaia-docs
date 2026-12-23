"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { TiptapEditor } from "./editor/TiptapEditor";

interface DocumentEditorProps {
  document: {
    id: string;
    title: string;
    content: any;
    ownerId: string;
    ownerName?: string;
    permission?: string;
    updatedAt: string;
  };
  userId: string;
  isOwner: boolean;
  canEdit: boolean;
}

export default function DocumentEditor({
  document: initialDoc,
  userId,
  isOwner,
  canEdit,
}: DocumentEditorProps) {
  const router = useRouter();
  const [doc, setDoc] = useState(initialDoc);
  const [title, setTitle] = useState(initialDoc.title);
  const [content, setContent] = useState(initialDoc.content);
  const [saving, setSaving] = useState(false);
  const [shareDocId, setShareDocId] = useState<string | null>(null);
  const [shareUserId, setShareUserId] = useState("");
  const [sharePermission, setSharePermission] = useState("edit");

  useEffect(() => {
    setDoc(initialDoc);
    setTitle(initialDoc.title);
    setContent(initialDoc.content);
  }, [initialDoc]);

  const saveDebounceRef = useRef<NodeJS.Timeout | null>(null);

  const handleSave = async () => {
    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current);
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      if (res.ok) {
        const updated = await res.json();
        setDoc(updated);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAutosave = useCallback(() => {
    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current);
    }
    saveDebounceRef.current = setTimeout(() => {
      handleSave();
    }, 1000);
  }, [handleSave]);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    handleAutosave();
  };

  const handleContentChange = (newContent: any) => {
    setContent(newContent);
    handleAutosave();
  };

  const handleAddShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareUserId) return;
    const res = await fetch(`/api/documents/${doc.id}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: shareUserId, permission: sharePermission }),
    });
    if (res.ok) {
      setShareDocId(null);
      setShareUserId("");
      setSharePermission("edit");
    }
  };

  const canEditDoc = isOwner || doc.permission === "edit";

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 bg-white">
        <div className="flex items-center gap-4">
          {!isOwner && doc.ownerName && (
            <span className="text-xs bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded">
              Shared by {doc.ownerName}
            </span>
          )}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-zinc-500">{doc.title}</span>
            {!canEditDoc && <span className="text-xs text-zinc-400">view only</span>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isOwner && (
            <button
              onClick={() => setShareDocId(doc.id)}
              className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
            >
              Share
            </button>
          )}
          <button
            onClick={() => router.push("/documents")}
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            Back to documents
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              disabled={!canEditDoc}
              placeholder="Untitled"
              className={`text-xl font-bold ${
                canEditDoc
                  ? "border-b-2 border-zinc-900 focus:border-zinc-500 outline-none"
                  : "border-transparent text-zinc-400"
              } px-4 py-2`}
            />
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>

          <TiptapEditor
            content={content}
            onChange={handleContentChange}
            onSave={handleSave}
            editable={canEditDoc}
          />

          <p className="mt-4 text-xs text-zinc-400">
            Autosaves on blur. Last updated:{" "}
            {new Date(doc.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>

      {shareDocId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Share document</h2>
            <form onSubmit={handleAddShare} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">User ID</label>
                <input
                  type="text"
                  value={shareUserId}
                  onChange={(e) => setShareUserId(e.target.value)}
                  placeholder="Paste user ID here"
                  className="w-full px-4 py-2 border border-zinc-300 rounded-lg"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Permission</label>
                <select
                  value={sharePermission}
                  onChange={(e) => setSharePermission(e.target.value)}
                  className="w-full px-4 py-2 border border-zinc-300 rounded-lg"
                >
                  <option value="edit">Can edit</option>
                  <option value="view">Can view</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShareDocId(null)}
                  className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 text-white rounded hover:bg-zinc-800"
                >
                  Share
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}