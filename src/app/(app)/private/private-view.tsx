"use client";

import { useState, useTransition } from "react";
import { LockIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Sheet } from "@/components/sheet";
import type { PrivateCategory, PrivateEntry } from "@/lib/types";
import {
  changePasscode,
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

type Tab = "list" | "wheel";

export function PrivateView({
  categories,
  uncategorizedEntries,
}: {
  categories: PrivateCategory[];
  uncategorizedEntries: PrivateEntry[];
}) {
  const [tab, setTab] = useState<Tab>("list");
  const [newCategory, setNewCategory] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [passcodeSheetOpen, setPasscodeSheetOpen] = useState(false);
  const [pending, startTransition] = useTransition();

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
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" className="toggle" aria-pressed={tab === "list"} onClick={() => setTab("list")}>
            Categories
          </button>
          <button type="button" className="toggle" aria-pressed={tab === "wheel"} onClick={() => setTab("wheel")}>
            Wheel
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPasscodeSheetOpen(true)}
            className="btn-secondary min-h-10 px-3 text-xs"
          >
            Passcode
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => lockVault())}
            className="btn-secondary flex min-h-10 items-center gap-1.5 px-3 text-xs"
          >
            <LockIcon size={14} />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {tab === "wheel" ? (
        <PrivateWheel categories={categories} uncategorizedEntries={uncategorizedEntries} />
      ) : (
        <div className="flex flex-col gap-4">
          <form onSubmit={handleAddCategory} className="card flex gap-2 p-3">
            <label htmlFor="new-category" className="sr-only">
              New category name
            </label>
            <input
              id="new-category"
              type="text"
              maxLength={80}
              className="input flex-1"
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

          {categories.length === 0 && uncategorizedEntries.length === 0 ? (
            <div className="card p-5 text-center text-sm text-muted">
              No categories or entries yet. Add a quick entry or create a category above.
            </div>
          ) : (
            categories.map((cat) => <CategoryCard key={cat.id} category={cat} />)
          )}
        </div>
      )}

      <ChangePasscodeSheet open={passcodeSheetOpen} onClose={() => setPasscodeSheetOpen(false)} />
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
          {entry.in_wheel ? "In wheel" : "Off wheel"}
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
      <div className="flex flex-col">
        <h2 className="text-base font-bold">No category</h2>
        <p className="text-xs text-muted">
          {entries.length} {entries.length === 1 ? "entry" : "entries"}
        </p>
      </div>

      {entries.length > 0 && (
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

      <form onSubmit={handleAddEntry} className="flex gap-2 border-t border-divider pt-3">
        <label htmlFor="entry-uncategorized" className="sr-only">
          Add entry without category
        </label>
        <input
          id="entry-uncategorized"
          type="text"
          maxLength={160}
          className="input flex-1 text-sm"
          value={entryTitle}
          onChange={(e) => setEntryTitle(e.target.value)}
          placeholder="Add entry without category…"
        />
        <button
          type="submit"
          disabled={pending || !entryTitle.trim()}
          aria-label="Add entry without category"
          className="btn-secondary flex min-h-11 items-center gap-1 px-3 text-xs"
        >
          <PlusIcon size={14} />
          <span>Add</span>
        </button>
      </form>
    </section>
  );
}

function CategoryCard({ category }: { category: PrivateCategory }) {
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
      <div className="flex items-start justify-between gap-2">
        {editingName ? (
          <form onSubmit={handleRename} className="flex flex-1 gap-2">
            <input
              type="text"
              maxLength={80}
              className="input flex-1"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              autoFocus
            />
            <button type="submit" disabled={pending} className="btn-primary min-h-10 px-3 text-xs">
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftName(category.name);
                setEditingName(false);
              }}
              className="btn-secondary min-h-10 px-3 text-xs"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex flex-col">
            <h2 className="text-base font-bold">{category.name}</h2>
            <p className="text-xs text-muted">
              {category.entries.length} {category.entries.length === 1 ? "entry" : "entries"}
            </p>
          </div>
        )}

        {!editingName && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="toggle text-xs"
              aria-pressed={category.in_wheel}
              disabled={pending}
              onClick={() => startTransition(async () => { await toggleCategoryWheel(category.id, !category.in_wheel); })}
            >
              {category.in_wheel ? "In wheel" : "Off wheel"}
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

      {category.entries.length > 0 && (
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

      <form onSubmit={handleAddEntry} className="flex gap-2 border-t border-divider pt-3">
        <label htmlFor={`entry-${category.id}`} className="sr-only">
          Add entry to {category.name}
        </label>
        <input
          id={`entry-${category.id}`}
          type="text"
          maxLength={160}
          className="input flex-1 text-sm"
          value={entryTitle}
          onChange={(e) => setEntryTitle(e.target.value)}
          placeholder="Add an entry…"
        />
        <button
          type="submit"
          disabled={pending || !entryTitle.trim()}
          aria-label={`Add entry to ${category.name}`}
          className="btn-secondary flex min-h-11 items-center gap-1 px-3 text-xs"
        >
          <PlusIcon size={14} />
          <span>Add</span>
        </button>
      </form>
    </section>
  );
}

function ChangePasscodeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await changePasscode(current, next, confirm);
      if (res.error) setError(res.error);
      else {
        setCurrent("");
        setNext("");
        setConfirm("");
        setSaved(true);
      }
    });
  }

  return (
    <Sheet open={open} onClose={onClose} title="Change passcode">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="field">
          <span>Current passcode</span>
          <input
            type="password"
            className="input"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>New passcode</span>
          <input
            type="password"
            className="input"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="At least 4 characters"
            required
          />
        </label>
        <label className="field">
          <span>Confirm new passcode</span>
          <input
            type="password"
            className="input"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </label>
        {error && (
          <p role="alert" className="text-[13px] font-bold text-danger">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="text-[13px] font-bold text-success">
            Passcode updated.
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary min-h-11 text-sm">
          {pending ? "Saving…" : "Update passcode"}
        </button>
      </form>
    </Sheet>
  );
}
