import { Suspense } from "react";
import Link from "next/link";
import { getViewer } from "@/lib/dal";
import { BagIcon, CalendarIcon, ChevronRightIcon, WheelIcon } from "@/components/icons";
import { OpenMenuButton } from "./open-menu-button";
import { DaysTogether } from "./days-together";
import { LoveSection, type MeterRow, type Note } from "./love-section";
import { SkeletonBlock } from "@/components/ui";
import { connection } from "next/server";
import { daysAgoISO, pickRandom } from "@/lib/format";

const SECTIONS = [
  {
    href: "/wishlist",
    title: "Wishlist",
    text: "Things we want to have.",
    Icon: BagIcon,
    tile: "bg-peach",
  },
  {
    href: "/wheel",
    title: "Wheel",
    text: "Add the options and let chance decide.",
    Icon: WheelIcon,
    tile: "bg-tile",
  },
  {
    href: "/plans",
    title: "Plans",
    text: "Things to do together, someday or this weekend.",
    Icon: CalendarIcon,
    tile: "bg-tile",
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6 pt-2">
      <section className="flex flex-col gap-1.5 rounded-[26px] bg-sky px-5.5 pt-7 pb-6">
        <p className="text-[15px] font-semibold text-ink-soft">Hi,</p>
        <h1 className="text-[56px] leading-none font-extrabold tracking-[-0.03em]">
          <Suspense fallback={<span className="inline-block h-12 w-40 rounded-xl bg-surface/60" />}>
            <FirstName />
          </Suspense>
        </h1>
        <p className="mt-2.5 text-base text-ink-soft">What are we doing today?</p>
        <DaysTogether />
      </section>

      <section aria-labelledby="sections" className="flex flex-col gap-2.5">
        <h2 id="sections" className="eyebrow">
          Sections
        </h2>
        {SECTIONS.map(({ href, title, text, Icon, tile }) => (
          <Link key={href} href={href} className="card flex min-h-11 items-center gap-3.5 px-4 py-3.5">
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tile}`}>
              <Icon />
            </span>
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="font-bold">{title}</span>
              <span className="text-sm text-muted">{text}</span>
            </span>
            <ChevronRightIcon size={18} className="text-muted" />
          </Link>
        ))}
        <OpenMenuButton />
      </section>

      <Suspense fallback={<SkeletonBlock className="h-72" />}>
        <LoveData />
      </Suspense>
    </div>
  );
}

/** Uno de los sobrenombres que te puso tu churri, distinto en cada visita. Si no hay, tu nombre. */
async function FirstName() {
  const { supabase, email, name, isMember } = await getViewer();
  if (!isMember) return <>{name}</>;
  await connection();
  const { data } = await supabase.from("nicknames").select("nickname").eq("for_member", email);
  const nickname = pickRandom((data ?? []).map((r) => r.nickname as string));
  return <>{nickname ?? name}</>;
}

async function LoveData() {
  const viewer = await getViewer();
  if (!viewer.isMember) return null;
  const me = viewer.members.find((m) => m.email === viewer.email) ?? { email: viewer.email, name: viewer.name };
  const partner = viewer.members.find((m) => m.email !== viewer.email) ?? null;

  // Últimos 3 días: el teléfono decide cuál es "hoy" según su zona horaria.
  const since = daysAgoISO(3);
  const [notes, meter] = await Promise.all([
    viewer.supabase
      .from("love_notes")
      .select("author, message, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    viewer.supabase.from("love_meter").select("member, day, level").gte("day", since),
  ]);

  const rows = (notes.data ?? []) as (Note & { author: string })[];
  const pick = (email: string | undefined) => {
    const n = rows.find((r) => r.author === email);
    return n ? { message: n.message, created_at: n.created_at } : null;
  };

  return (
    <LoveSection
      me={me}
      partner={partner}
      partnerNote={pick(partner?.email)}
      myNote={pick(me.email)}
      meter={(meter.data ?? []) as MeterRow[]}
    />
  );
}
