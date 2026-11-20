import { Suspense } from "react";
import type { Metadata } from "next";
import { getViewer } from "@/lib/dal";
import type { WishItem, WishLink } from "@/lib/types";
import { NotMember, PageHeader, SkeletonBlock } from "@/components/ui";
import { WishlistView } from "./wishlist-view";

export const metadata: Metadata = { title: "Wishlist · Churris" };

export default function WishlistPage() {
  return (
    <>
      <PageHeader title="Wishlist" subtitle="Things we want to have." />
      <Suspense fallback={<WishlistLoading />}>
        <WishlistData />
      </Suspense>
    </>
  );
}

function WishlistLoading() {
  return (
    <div className="grid grid-cols-2 gap-3" role="status" aria-label="Loading">
      {Array.from({ length: 4 }, (_, i) => (
        <SkeletonBlock key={i} className="h-52" />
      ))}
    </div>
  );
}

async function WishlistData() {
  const viewer = await getViewer();
  if (!viewer.isMember) return <NotMember />;

  const { data } = await viewer.supabase
    .from("wishlist_items")
    .select("id, created_by, name, price, description, where_to_buy, links, wanted_by, image_path, bought, created_at")
    .order("created_at", { ascending: false });

  const items = ((data ?? []) as WishItem[]).map((item) => ({
    ...item,
    price: item.price === null ? null : Number(item.price),
    links: Array.isArray(item.links) ? (item.links as WishLink[]) : [],
  }));

  // Fotos del bucket privado: URLs firmadas por 1 hora.
  const paths = items.map((i) => i.image_path).filter((p): p is string => Boolean(p));
  const signed: Record<string, string> = {};
  if (paths.length) {
    const { data: urls } = await viewer.supabase.storage.from("fotos").createSignedUrls(paths, 3600);
    urls?.forEach((u) => {
      if (u.path && u.signedUrl) signed[u.path] = u.signedUrl;
    });
  }

  return (
    <WishlistView
      items={items.map((i) => ({ ...i, imageUrl: i.image_path ? (signed[i.image_path] ?? null) : null }))}
      members={viewer.members}
      viewerEmail={viewer.email}
      userId={viewer.userId}
    />
  );
}
