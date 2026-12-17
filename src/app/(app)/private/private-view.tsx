"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDownIcon, ChevronRightIcon, LockIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import type { PrivateCategory, PrivateDare, PrivateDareCategory, PrivateDareRule, PrivateEntry } from "@/lib/types";
import {
  createCategory,
  createEntry,
  deleteCategory,
  deleteEntry,
  lockVault,
  renameCategory,
  toggleCategoryWheel,
  toggleEntryWheel,
} from "./actions";
import { PrivateWheel } from "./private-wheel";
import { RetoView } from "./reto-view";

type Tab = "list" | "wheel" | "reto";

export function PrivateView({
  categories,
  uncategorizedEntries,
  dareCategories,
  dares,
  dareRules,
}: {
  categories: PrivateCategory[];
  uncategorizedEntries: PrivateEntry[];
  dareCategories: PrivateDareCategory[];
  dares: PrivateDare[];
  dareRules: PrivateDareRule[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("list");
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Bloquear automáticamente al salir de la app, minimizar o cambiar de sección.
  useEffect(() => {
    const sendLock = () => {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/private/lock");
      } else {
        void fetch("/api/private/lock", { method: "POST", keepalive: true });
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        sendLock();
      } else if (document.visibilityState === "visible") {
        router.refresh();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", sendLock);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", sendLock);
      sendLock();
    };
  }, [router]);

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    setError(null);
    startTransition(async () => {
      const res = await createCategory(name);
      if (res.error) setError(res.error);
      else setNewCategory("");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => lockVault())}
          className="btn-secondary flex min-h-9 items-center gap-1.5 px-3 text-xs"
        >
          <LockIcon size={13} />
          <span>Lock</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          className="toggle justify-center px-2 text-xs"
          aria-pressed={tab === "list"}
          onClick={() => setTab("list")}
        >
          Categories
        </button>
        <button
          type="button"
          className="toggle justify-center px-2 text-xs"
          aria-pressed={tab === "wheel"}
          onClick={() => setTab("wheel")}
        >
          Wheel
        </button>
        <button
          type="button"
          className="toggle justify-center px-2 text-xs"
          aria-pressed={tab === "reto"}
          onClick={() => setTab("reto")}
        >
          Reto o Reto
        </button>
      </div>

      {tab === "reto" ? (
        <RetoView dareCategories={dareCategories} dares={dares} dareRules={dareRules} />
      ) : tab === "wheel" ? (
        <PrivateWheel categories={categories} uncategorizedEntries={uncategorizedEntries} />
      ) : (
        <div className="flex flex-col gap-3">
          <form onSubmit={handleAddCategory} className="card flex gap-2 p-3">
            <label htmlFor="new-category" className="sr-only">
              New category name
            </label>
            <input
              id="new-category"
              type="text"
              maxLength={80}
              className="input min-w-0 flex-1"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category…"
            />
            <button type="submit" disabled={pending || !newCategory.trim()} className="btn-primary shrink-0 px-4 text-sm">
              Add
            </button>
          </form>

          {error && (
            <p role="alert" className="text-[13px] font-bold text-danger">
              {error}
            </p>
          )}

          <UncategorizedCard entries={uncategorizedEntries} />

          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      )}
    </div>
  );
}

function EntryRow({
  entry,
  pending,
  onToggleWheel,
  onDelete,
}: {
  entry: PrivateEntry;
  pending: boolean;
  onToggleWheel: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-center justify-between gap-2 py-2.5">
      <span className="min-w-0 flex-1 text-sm font-medium break-words">{entry.title}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          className="toggle text-xs"
          aria-pressed={entry.in_wheel}
          disabled={pending}
          onClick={onToggleWheel}
        >
          {entry.in_wheel ? "In wheel" : "Off"}
        </button>
        <button
          type="button"
          aria-label={`Delete ${entry.title}`}
          disabled={pending}
          onClick={onDelete}
          className="icon-btn size-9 text-muted hover:text-danger"
        >
          <TrashIcon size={15} />
        </button>
      </div>
    </li>
  );
}

function UncategorizedCard({ entries }: { entries: PrivateEntry[] }) {
  const [expanded, setExpanded] = useState(true);
  const [entryTitle, setEntryTitle] = useState("");
  const [pending, startTransition] = useTransition();

  function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    const title = entryTitle.trim();
    if (!title) return;
    startTransition(async () => {
      const res = await createEntry(null, title);
      if (!res.error) setEntryTitle("");
    });
  }

  return (
    <section className="card flex flex-col gap-3 p-4">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-2 text-left"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-tile text-muted">
          {expanded ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-base font-bold">No category</span>
          <span className="text-xs text-muted">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
          </span>
        </span>
      </button>

      {expanded && entries.length > 0 && (
        <ul className="flex flex-col divide-y divide-divider border-t border-divider">
          {entries.map((entry) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              pending={pending}
              onToggleWheel={() => startTransition(async () => { await toggleEntryWheel(entry.id, !entry.in_wheel); })}
              onDelete={() => startTransition(async () => { await deleteEntry(entry.id); })}
            />
          ))}
        </ul>
      )}

      {expanded && (
        <form onSubmit={handleAddEntry} className="flex gap-2 border-t border-divider pt-3">
          <label htmlFor="entry-uncategorized" className="sr-only">
            Add entry without category
          </label>
          <input
            id="entry-uncategorized"
            type="text"
            maxLength={160}
            className="input min-w-0 flex-1 text-sm"
            value={entryTitle}
            onChange={(e) => setEntryTitle(e.target.value)}
            placeholder="Add entry without category…"
          />
          <button
            type="submit"
            disabled={pending || !entryTitle.trim()}
            aria-label="Add entry without category"
            className="btn-secondary flex min-h-11 shrink-0 items-center gap-1 px-3 text-xs"
          >
            <PlusIcon size={14} />
            <span>Add</span>
          </button>
        </form>
      )}
    </section>
  );
}

function CategoryCard({ category }: { category: PrivateCategory }) {
  const [expanded, setExpanded] = useState(true);
  const [entryTitle, setEntryTitle] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(category.name);
  const [pending, startTransition] = useTransition();

  function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    const title = entryTitle.trim();
    if (!title) return;
    startTransition(async () => {
      const res = await createEntry(category.id, title);
      if (!res.error) setEntryTitle("");
    });
  }

  function handleRename(e: React.FormEvent) {
    e.preventDefault();
    const next = draftName.trim();
    if (!next) return;
    startTransition(async () => {
      const res = await renameCategory(category.id, next);
      if (!res.error) setEditingName(false);
    });
  }

  return (
    <section className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        {editingName ? (
          <form onSubmit={handleRename} className="flex min-w-0 flex-1 gap-2">
            <input
              type="text"
              maxLength={80}
              className="input min-w-0 flex-1"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              autoFocus
            />
            <button type="submit" disabled={pending} className="btn-primary min-h-10 shrink-0 px-3 text-xs">
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftName(category.name);
                setEditingName(false);
              }}
              className="btn-secondary min-h-10 shrink-0 px-3 text-xs"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-tile text-muted">
              {expanded ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-base font-bold">{category.name}</span>
              <span className="text-xs text-muted">
                {category.entries.length} {category.entries.length === 1 ? "entry" : "entries"}
              </span>
            </span>
          </button>
        )}

        {!editingName && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="toggle text-xs"
              aria-pressed={category.in_wheel}
              disabled={pending}
              onClick={() => startTransition(async () => { await toggleCategoryWheel(category.id, !category.in_wheel); })}
            >
              {category.in_wheel ? "In wheel" : "Off"}
            </button>
            <button
              type="button"
              aria-label={`Rename ${category.name}`}
              onClick={() => {
                setDraftName(category.name);
                setEditingName(true);
              }}
              className="icon-btn size-9 text-muted"
            >
              <PencilIcon size={16} />
            </button>
            <button
              type="button"
              aria-label={`Delete ${category.name}`}
              disabled={pending}
              onClick={() => startTransition(async () => { await deleteCategory(category.id); })}
              className="icon-btn size-9 text-danger"
            >
              <TrashIcon size={16} />
            </button>
          </div>
        )}
      </div>

      {expanded && category.entries.length > 0 && (
        <ul className="flex flex-col divide-y divide-divider border-t border-divider">
          {category.entries.map((entry) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              pending={pending}
              onToggleWheel={() => startTransition(async () => { await toggleEntryWheel(entry.id, !entry.in_wheel); })}
              onDelete={() => startTransition(async () => { await deleteEntry(entry.id); })}
            />
          ))}
        </ul>
      )}

      {expanded && (
        <form onSubmit={handleAddEntry} className="flex gap-2 border-t border-divider pt-3">
          <label htmlFor={`entry-${category.id}`} className="sr-only">
            Add entry to {category.name}
          </label>
          <input
            id={`entry-${category.id}`}
            type="text"
            maxLength={160}
            className="input min-w-0 flex-1 text-sm"
            value={entryTitle}
            onChange={(e) => setEntryTitle(e.target.value)}
            placeholder="Add an entry…"
          />
          <button
            type="submit"
            disabled={pending || !entryTitle.trim()}
            aria-label={`Add entry to ${category.name}`}
            className="btn-secondary flex min-h-11 shrink-0 items-center gap-1 px-3 text-xs"
          >
            <PlusIcon size={14} />
            <span>Add</span>
          </button>
        </form>
      )}
    </section>
  );
}
