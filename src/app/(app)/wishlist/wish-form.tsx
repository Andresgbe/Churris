"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { Member } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { compressImage, extensionFor } from "@/lib/image";
import { hostOf, isSafeUrl, parseAmount } from "@/lib/format";
import { CloseIcon, PhotoIcon } from "@/components/icons";
import { saveWish } from "./actions";
import type { ViewItem } from "./wishlist-view";

function normalizeUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
}

export function WishForm({
  item,
  members,
  viewerEmail,
  userId,
  onDone,
}: {
  item: ViewItem | null;
  members: Member[];
  viewerEmail: string;
  userId: string;
  onDone: () => void;
}) {
  const ids = useId();
  const [name, setName] = useState(item?.name ?? "");
  const [price, setPrice] = useState(item?.price != null ? String(item.price) : "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [whereToBuy, setWhereToBuy] = useState(item?.where_to_buy ?? "");
  const [links, setLinks] = useState<string[]>(item?.links.map((l) => l.url) ?? []);
  const [linkDraft, setLinkDraft] = useState("");
  const [wantedBy, setWantedBy] = useState<string | null>(
    item ? item.wanted_by : (members.find((m) => m.email === viewerEmail)?.email ?? null),
  );
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(item?.imageUrl ?? null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();
  const busy = uploading || pending;

  // Vista previa local de la foto elegida; se libera al cambiarla o al cerrar el formulario.
  const localUrl = useRef<string | null>(null);
  useEffect(() => () => releasePreview(), []);

  function releasePreview() {
    if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    localUrl.current = null;
  }

  function pickPhoto(f: File) {
    releasePreview();
    localUrl.current = URL.createObjectURL(f);
    setFile(f);
    setPreview(localUrl.current);
    setPhotoRemoved(false);
  }

  function addLink() {
    const url = normalizeUrl(linkDraft);
    if (!url) return;
    if (!isSafeUrl(url)) {
      setError("That link doesn't look right.");
      return;
    }
    if (links.length >= 10) {
      setError("Up to 10 links.");
      return;
    }
    setLinks((prev) => (prev.includes(url) ? prev : [...prev, url]));
    setLinkDraft("");
    setError(null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Give it a name.");

    const priceValue = price.trim() ? parseAmount(price) : null;
    if (price.trim() && priceValue === null) return setError("Check the price.");

    // Un link escrito pero sin tocar "Add" también se guarda.
    const pendingUrl = normalizeUrl(linkDraft);
    const allLinks = pendingUrl && isSafeUrl(pendingUrl) && !links.includes(pendingUrl) ? [...links, pendingUrl] : links;

    const supabase = createClient();
    let imagePath = photoRemoved ? null : (item?.image_path ?? null);
    let uploaded: string | null = null;

    if (file) {
      setUploading(true);
      const blob = await compressImage(file);
      const path = `${userId}/${crypto.randomUUID()}.${extensionFor(blob)}`;
      const { error: upErr } = await supabase.storage
        .from("fotos")
        .upload(path, blob, { contentType: blob.type || "image/jpeg" });
      setUploading(false);
      if (upErr) return setError("Couldn't upload the photo. Try again.");
      imagePath = path;
      uploaded = path;
    }

    startTransition(async () => {
      const res = await saveWish(item?.id ?? null, {
        name,
        price: priceValue,
        description,
        whereToBuy,
        links: allLinks,
        wantedBy,
        imagePath,
      });
      if (res.error) {
        if (uploaded) await supabase.storage.from("fotos").remove([uploaded]);
        setError(res.error);
        return;
      }
      onDone();
    });
  }

  const people = [...members.map((m) => ({ value: m.email as string | null, label: m.name })), { value: null, label: "Both" }];

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      {preview ? (
        <div className="relative h-40 overflow-hidden rounded-2xl bg-tile">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Photo preview" className="h-full w-full object-cover" />
          <div className="absolute right-2 bottom-2 flex gap-2">
            <label htmlFor={`${ids}-photo`} className="btn-secondary min-h-10 cursor-pointer bg-surface px-3 text-sm">
              Change
            </label>
            <button
              type="button"
              onClick={() => {
                releasePreview();
                setFile(null);
                setPreview(null);
                setPhotoRemoved(true);
              }}
              className="btn-secondary min-h-10 bg-surface px-3 text-sm"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={`${ids}-photo`}
          className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-line-strong bg-background text-sm font-semibold text-ink-soft"
        >
          <PhotoIcon />
          Add a photo
        </label>
      )}
      <input
        id={`${ids}-photo`}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pickPhoto(f);
          e.target.value = "";
        }}
      />

      <div className="grid grid-cols-[2fr_1fr] gap-2.5">
        <label className="field">
          Name
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            placeholder="E.g. Wall clock"
            required
          />
        </label>
        <label className="field">
          Price
          <input
            className="input"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode="decimal"
            placeholder="0"
          />
        </label>
      </div>

      <label className="field">
        Description
        <textarea
          className="input resize-none leading-snug"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          placeholder="Size, color, model, why you want it…"
        />
      </label>

      <label className="field">
        Where to get it
        <input
          className="input"
          value={whereToBuy}
          onChange={(e) => setWhereToBuy(e.target.value)}
          maxLength={200}
          placeholder="Store, mall or city"
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-link`} className="text-[13px] font-bold">
          Links
        </label>
        <div className="flex gap-2">
          <input
            id={`${ids}-link`}
            className="input min-w-0 flex-1"
            type="url"
            inputMode="url"
            value={linkDraft}
            onChange={(e) => setLinkDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
            placeholder="Paste a link"
          />
          <button type="button" onClick={addLink} className="btn-secondary min-h-12 shrink-0 border border-line-strong">
            Add
          </button>
        </div>
        {links.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {links.map((url) => (
              <li key={url} className="flex items-center gap-2 rounded-xl bg-background py-1 pr-1 pl-3">
                <span className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-bold">{hostOf(url)}</span>{" "}
                  <span className="text-muted">{url.replace(/^https?:\/\/[^/]+/, "")}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLinks((prev) => prev.filter((u) => u !== url))}
                  aria-label={`Remove link ${hostOf(url)}`}
                  className="icon-btn size-9 text-muted"
                >
                  <CloseIcon size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div role="group" aria-labelledby={`${ids}-who`} className="flex flex-col gap-1.5">
        <span id={`${ids}-who`} className="text-[13px] font-bold">
          Who wants it?
        </span>
        <div className="grid grid-cols-3 gap-2">
          {people.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={wantedBy === p.value}
              onClick={() => setWantedBy(p.value)}
              className="toggle"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[13px] font-bold text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary">
        {uploading ? "Uploading photo…" : pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
