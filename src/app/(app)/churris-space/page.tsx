import type { Metadata } from "next";
import { ExternalIcon, MusicIcon } from "@/components/icons";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Churris Space · Churris" };

const SPOTIFY_TRACK_URL = "https://open.spotify.com/track/0ZKh6VWAEkddp7vA95k81q";

export default function ChurrisSpacePage() {
  return (
    <>
      <PageHeader title="Churris Space" subtitle="Our song, always a tap away." />

      <section className="card flex flex-col gap-4 p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky">
            <MusicIcon size={22} />
          </span>
          <div className="flex flex-col">
            <h2 className="text-base font-bold">Out of My League</h2>
            <p className="text-sm text-muted">Fitz and The Tantrums</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl bg-black p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/churris-space-spotify.jpg"
            alt="Spotify code for Out of My League by Fitz and The Tantrums"
            className="mx-auto h-auto w-full max-w-xs"
          />
        </div>

        <p className="text-center text-sm text-muted">
          Scan this code in Spotify, or tap below if it doesn&apos;t open.
        </p>

        <a
          href={SPOTIFY_TRACK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 text-sm"
        >
          <span>Click here to open in Spotify</span>
          <ExternalIcon size={16} />
        </a>
      </section>
    </>
  );
}
