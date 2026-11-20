"use client";

import { useState, useTransition } from "react";
import type { Member, WishItem } from "@/lib/types";
import { formatMoney, hostOf, isSafeUrl } from "@/lib/format";
import { Fab } from "@/components/app-shell";
import { Sheet } from "@/components/sheet";
import {
  BagIcon,
  CheckIcon,
  ExternalIcon,
  LinkIcon,
  PencilIcon,
  PinIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import { deleteWish, setBought } from "./actions";
import { WishForm } from "./wish-form";

export type ViewItem = WishItem & { imageUrl: string | null };

const TINTS = ["bg-tile", "bg-peach", "bg-lilac", "bg-mint"];

function tintFor(id: string) {
  let sum = 0;
  for (const ch of id) sum += ch.charCodeAt(0);
  return TINTS[sum % TINTS.length];
}

export function WishlistView({
  items,
  members,
  viewerEmail,
  userId,
}: {
  items: ViewItem[];
  members: Member[];
  viewerEmail: string;
  userId: string;
}) {
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<{ item: ViewItem | null } | null>(null);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const nameOf = (email: string | null) =>
    email ? (members.find((m) => m.email === email)?.name ?? "Someone") : "Both";

  const filters = [
    { key: "all", label: "All" },
    ...members.map((m) => ({ key: m.email, label: m.name })),
    { key: "bought", label: "Bought" },
  ];

  const visible = items
    .filter((i) => {
      if (filter === "all") return true;
      if (filter === "bought") return i.bought;
      return i.wanted_by === filter || i.wanted_by === null;
    })
    .sort((a, b) => Number(a.bought) - Number(b.bought));

  const wanted = items.filter((i) => !i.bought).length;

  return (
    <>
      <div className="flex items-center justify-between gap-3 pb-3">
        <div role="group" aria-label="Filter" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className="toggle shrink-0 rounded-full px-4"
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <p className="pb-3 text-[13px] font-semibold text-muted">{wanted} still wanted</p>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-[15px] text-muted">
          {items.length === 0 ? "Nothing here yet. Add the first thing you want." : "Nothing here."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {visible.map((item) => (
            <li key={item.id} className="flex">
              <button
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`card flex w-full flex-col overflow-hidden text-left ${item.bought ? "opacity-60" : ""}`}
              >
                <span className={`relative flex h-30 items-center justify-center text-muted ${tintFor(item.id)}`}>
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <BagIcon size={34} strokeWidth={1.5} />
                  )}
                  {item.bought && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">
                      Bought
                    </span>
                  )}
                  {item.links.length > 0 && (
                    <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-ink">
                      <LinkIcon size={12} />
                      {item.links.length}
                    </span>
                  )}
                </span>
                <span className="flex flex-1 flex-col gap-1.5 p-3">
                  <span className={`text-[15px] leading-snug font-bold ${item.bought ? "line-through" : ""}`}>
                    {item.name}
                  </span>
                  <span className="mt-auto flex items-center justify-between gap-1.5">
                    <span className="text-[15px] font-extrabold">
                      {item.price !== null ? formatMoney(item.price) : ""}
                    </span>
                    <span className="rounded-md bg-tile px-2 py-0.5 text-[11px] font-bold">
                      {nameOf(item.wanted_by)}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Fab onClick={() => setForm({ item: null })}>
        <PlusIcon size={20} />
        Add item
      </Fab>

      <Sheet open={selected !== null} onClose={() => setSelectedId(null)} title={selected?.name ?? "Item"}>
        {selected && (
          <Detail
            item={selected}
            wantedBy={nameOf(selected.wanted_by)}
            onEdit={() => {
              setSelectedId(null);
              setForm({ item: selected });
            }}
            onDeleted={() => setSelectedId(null)}
          />
        )}
      </Sheet>

      <Sheet open={form !== null} onClose={() => setForm(null)} title={form?.item ? "Edit item" : "New item"}>
        {form && (
          <WishForm
            key={form.item?.id ?? "new"}
            item={form.item}
            members={members}
            viewerEmail={viewerEmail}
            userId={userId}
            onDone={() => setForm(null)}
          />
        )}
      </Sheet>
    </>
  );
}

function Detail({
  item,
  wantedBy,
  onEdit,
  onDeleted,
}: {
  item: ViewItem;
  wantedBy: string;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const links = item.links.filter((l) => isSafeUrl(l.url));

  return (
    <div className="flex flex-col gap-4">
      <div className={`flex h-44 items-center justify-center overflow-hidden rounded-2xl text-muted ${tintFor(item.id)}`}>
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <BagIcon size={40} strokeWidth={1.4} />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-tile px-2.5 py-0.5 text-xs font-bold">
            {wantedBy === "Both" ? "Both want it" : `${wantedBy} wants it`}
          </span>
          {item.bought && (
            <span className="rounded-md bg-ink px-2.5 py-0.5 text-xs font-bold text-white">Bought</span>
          )}
        </div>
        {item.price !== null && (
          <span className="text-xl font-extrabold text-accent">{formatMoney(item.price)}</span>
        )}
      </div>

      {item.description && (
        <div className="flex flex-col gap-1.5">
          <h3 className="eyebrow">Description</h3>
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-ink-soft">{item.description}</p>
        </div>
      )}

      {item.where_to_buy && (
        <div className="flex flex-col gap-1.5">
          <h3 className="eyebrow">Where to get it</h3>
          <p className="flex items-center gap-2 text-[15px]">
            <PinIcon size={18} className="shrink-0 text-muted" />
            {item.where_to_buy}
          </p>
        </div>
      )}

      {links.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="eyebrow">Links</h3>
          {links.map((link, i) => (
            <a
              key={`${link.url}-${i}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-3 rounded-2xl border border-line px-3.5 py-3"
            >
              <span className="flex size-8.5 shrink-0 items-center justify-center rounded-[10px] bg-tile">
                <LinkIcon size={16} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-bold">{link.label || hostOf(link.url)}</span>
                <span className="truncate text-[13px] text-muted">{link.url.replace(/^https?:\/\//, "")}</span>
              </span>
              <ExternalIcon size={16} className="shrink-0 text-muted" />
            </a>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await setBought(item.id, !item.bought);
            setError(res.error ?? null);
          })
        }
        className={item.bought ? "btn-secondary min-h-13" : "btn-primary"}
      >
        {!item.bought && <CheckIcon size={18} />}
        {item.bought ? "Move back to wanted" : "Mark as bought"}
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onEdit} disabled={pending} className="btn-secondary">
          <PencilIcon size={18} />
          Edit
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirm(`Delete "${item.name}"?`)) return;
            startTransition(async () => {
              const res = await deleteWish(item.id);
              if (res.error) setError(res.error);
              else onDeleted();
            });
          }}
          className="btn-secondary text-danger"
        >
          <TrashIcon size={18} />
          Delete
        </button>
      </div>
    </div>
  );
}
