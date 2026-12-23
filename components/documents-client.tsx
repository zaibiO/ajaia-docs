"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

export type Doc = {
  id: string;
  title: string;
  content: any;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  ownerName?: string;
  permission?: string;
};

interface DocumentsClientProps {
  initialDocuments: Doc[];
}

export default function DocumentsClient({ initialDocuments }: DocumentsClientProps) {
  const router = useRouter();
  const [scope, setScope] = useState<"owned" | "shared">("owned");
  const [docs, setDocs] = useState<Doc[]>(initialDocuments);
  const [loading, setLoading] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [shareDocId, setShareDocId] = useState<string | null>(null);
  const [shareUserId, setShareUserId] = useState("");
  const [sharePermission, setSharePermission] = useState("edit");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setDocs(initialDocuments);
  }, [initialDocuments]);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents?scope=${scope}`);
      if (res.ok) {
        const data = await res.json();
        setDocs(data);
      }
    } finally {
      setLoading(false);
    }
  }, [scope]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle }),
    });
    if (res.ok) {
      setNewTitle("");
      loadDocs();
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameId || !renameTitle.trim()) return;
    const res = await fetch(`/api/documents/${renameId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: renameTitle }),
    });
    if (res.ok) {
      setRenameId(null);
      setRenameTitle("");
      loadDocs();
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await fetch(`/api/documents/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    loadDocs();
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareDocId || !shareUserId) return;
    await fetch(`/api/documents/${shareDocId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: shareUserId, permission: sharePermission }),
    });
    setShareDocId(null);
    setShareUserId("");
    setSharePermission("edit");
    loadDocs();
  };

  const handleUnshare = async (docId: string, userId: string) => {
    await fetch(`/api/documents/${docId}/share/${userId}`, { method: "DELETE" });
    loadDocs();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (res.ok) {
      e.target.value = "";
      loadDocs();
    }
  };

  const ownedClass = scope === "owned" ? "px-4 py-2 rounded text-sm font-medium transition-colors bg-zinc-900 text-white" : "px-4 py-2 rounded text-sm font-medium transition-colors bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-50";
  const sharedClass = scope === "shared" ? "px-4 py-2 rounded text-sm font-medium transition-colors bg-zinc-900 text-white" : "px-4 py-2 rounded text-sm font-medium transition-colors bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-50";

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-zinc-900">Documents</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScope("owned")}
            className={ownedClass}
          >
            My Documents
          </button>
          <button
            onClick={() => setScope("shared")}
            className={sharedClass}
          >
            Shared with me
          </button>
        </div>
      </header>

      <div className="flex flex-col md:flex-row gap-4">
        <form onSubmit={handleCreate} className="flex-1 flex gap-2">
          <input
            type="text"
            placeholder="New document title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="flex-1 px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-zinc-500 focus:border-transparent"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50"
            disabled={!newTitle.trim()}
          >
            Create
          </button>
        </form>

        <label className="px-4 py-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 cursor-pointer flex items-center gap-2">
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Upload
          <input
            type="file"
            accept=".md,.txt,.docx"
            onChange={handleUpload}
            className="hidden"
          />
        </label>
      </div>

      {loading ? (
        <p className="text-zinc-500">Loading documents…</p>
      ) : docs.length === 0 ? (
        <p className="text-zinc-500 text-center">No documents found.</p>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between bg-white p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 cursor-pointer"
              onClick={() => router.push(`/documents/${doc.id}`)}
            >
              <div className="flex items-center gap-3 flex-1">
                {doc.ownerName ? (
                  <span className="text-xs bg-zinc-100 text-zinc-600 px-2 py-1 rounded">
                    Shared by {doc.ownerName}
                  </span>
                ) : null}
                <span className="font-medium text-zinc-900">{doc.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); setRenameId(doc.id); setRenameTitle(doc.title); }}
                  className="text-zinc-400 hover:text-zinc-600"
                  title="Rename"
                >
                  Rename
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setShareDocId(doc.id); }}
                  className="text-zinc-400 hover:text-zinc-600"
                  title="Share"
                >
                  Share
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteId(doc.id); }}
                  className="text-zinc-400 hover:text-red-500"
                  title="Delete"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {renameId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Rename document</h2>
            <form onSubmit={handleRename} className="space-y-4">
              <input
                type="text"
                value={renameTitle}
                onChange={(e) => setRenameTitle(e.target.value)}
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameId(null)}
                  className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 text-white rounded hover:bg-zinc-800"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {shareDocId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Share document</h2>
            <form onSubmit={handleShare} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">User ID</label>
                <input
                  type="text"
                  value={shareUserId}
                  onChange={(e) => setShareUserId(e.target.value)}
                  placeholder="Paste user ID here"
                  className="w-full px-4 py-2 border border-zinc-300 rounded-lg"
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

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Delete document?</h2>
            <p className="text-zinc-600 mb-6">This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}