@AGENTS.md

# Churris

App web privada para una pareja (Andres y Toti). Se usa sobre todo desde el teléfono
(PWA instalable). **Todo el texto de la interfaz va en inglés.**

## Stack

- **Next.js 16.4** (App Router) + **React 19.3** + **TypeScript**. Lee `AGENTS.md`: esta versión
  de Next cambia APIs. Por ejemplo, el middleware ahora es `src/proxy.ts`, y `PageProps`/`LayoutProps`
  son tipos globales.
- **Cache Components** y **Partial Prefetching** están activos (`next.config.ts`). Cualquier componente
  que lea la sesión (cookies) tiene que ir dentro de un `<Suspense>`, si no el build falla. Por eso cada
  página tiene un header estático y un componente `…Data` dentro de `<Suspense>` que llama a `getViewer()`.
- **Tailwind CSS 4**. Los tokens están en `src/app/globals.css` y se usan como utilidades
  (`bg-surface`, `text-muted`, `border-line`, `bg-sky`, `bg-accent`, `bg-peach`…). Clases propias:
  `.card`, `.eyebrow`, `.field`, `.input`, `.btn-primary`, `.btn-secondary`, `.toggle`
  (usa `aria-pressed`), `.icon-btn`. Solo tema claro.
- **Supabase** (`@supabase/ssr`) para auth, base de datos y storage.

## Supabase

- Proyecto: `lrvdcrajqxsybkpkdmmk` (servidor MCP `supabase-churris`, definido en `.mcp.json`).
- Variables en `.env.local` (no se commitea; plantilla en `.env.example`):
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Esquema (migraciones en `supabase/migrations/`, aplicadas en remoto):
  - `0001_init.sql`:
    - `members (email, name)`: lista blanca. Solo esos correos ven o crean contenido, aunque otra persona
      logre registrarse. La función `is_member()` (security definer) la usan las políticas RLS.
      Miembros actuales: Andres y Toti.
    - `items`: el feed viejo de notas/links/fotos. **La app ya no lo usa**; la tabla sigue ahí con sus datos.
    - Bucket privado `fotos`: rutas `fotos/<uid>/<uuid>.<ext>`, servidas con URLs firmadas de 1 h.
  - `0002_wishlist_plans_finance.sql`: `wishlist_items`, `plans` y `expenses`. Son compartidas: cualquier
    miembro ve, crea, edita y borra (`expenses` no se edita, solo se borra). `wanted_by`, `suggested_by`
    y `paid_by` guardan el **email** del miembro (`wanted_by` null = los dos). Una política extra en
    `storage.objects` deja ver las fotos de la wishlist a los dos.
- Las server actions siempre verifican con `requireMember()` (`src/lib/dal.ts`) y validan todo de nuevo;
  después llaman a `refresh()` de `next/cache` para que la pantalla se actualice.
- Login con correo y contraseña (`signInWithPassword`). No hay registro en la app: los usuarios se crean
  en el Dashboard (Authentication → Users → Add user, con "auto confirm") y su correo tiene que estar en
  `members`.
- Cambios de esquema: agrega una migración nueva en `supabase/migrations/` y aplícala con el MCP.
  Después revisa `get_advisors`.

## Estructura

- `src/proxy.ts`: refresca la sesión y redirige a `/login` si no hay usuario.
- `src/lib/supabase/{server,client}.ts`: clientes de Supabase para servidor y navegador.
- `src/lib/dal.ts`: `getViewer()` (sesión + miembros, una vez por request) y `requireMember()`.
- `src/lib/types.ts`, `format.ts` (dinero, fechas, links seguros), `finance.ts` (saldo entre los dos),
  `image.ts` (achica fotos antes de subirlas).
- `src/app/(app)/layout.tsx` + `src/components/app-shell.tsx`: barra superior, pestañas de abajo, menú
  hamburguesa (`<dialog>`) y `Fab`. `useOpenMenu()` abre el menú desde cualquier pantalla.
- `src/components/sheet.tsx`: hoja inferior con `<dialog>` nativo (foco, Escape, tocar fuera).
- Una carpeta por sección en `src/app/(app)/`: `page.tsx` (Home), `wishlist/`, `wheel/`, `plans/`,
  `body/`, `finance/`. Las que tienen datos llevan `page.tsx` (server), `*-view.tsx` (client) y `actions.ts`.
- `src/app/actions.ts`: `signOut`. `src/app/login/`: página y action de login.
- `src/app/manifest.ts` + `public/icons/`: PWA.

Las opciones de la ruleta (Wheel) se guardan en el `localStorage` de cada teléfono, no en la base.

## Diseño

Diseño de referencia (Claude Design): https://claude.ai/artifact/68EsN6gNU1Wod7seoKTbMB

- Estilo: adulto y sobrio, **sin corazones** y sin rojo. Fondo azul muy claro `#F4F7FB`, texto `#1F2A37`,
  muted `#5B6878`, bordes `#DDE5EF`, azul claro `#D6E8FA` para superficies destacadas, azul `#2F6FC4`
  para botones principales y un durazno `#F8E4D4` como toque cálido. Tipografía: Plus Jakarta Sans.
- Barra inferior (4 pestañas): **Home**, **Wishlist**, **Wheel**, **Plans**.
- Menú hamburguesa (arriba a la izquierda) con las secciones extra: **Body** y **Finance**.

Secciones:

1. **Home**: saludo "Hi, Toti" / "Hi, Andres" según quién entre y accesos a las secciones.
2. **Wishlist**: solo cosas **materiales**. Cuadrícula de tarjetas (foto, nombre, precio, quién lo quiere).
   Al tocar una se abre el detalle: descripción, dónde conseguirlo, varios links, "Mark as bought",
   editar y borrar. Los planes no van aquí.
3. **Wheel**: escribes las opciones, giras y sale una al azar (aleatoria de verdad, `crypto.getRandomValues`).
4. **Plans**: cosas para hacer juntos. Pestañas Ideas (sin fecha), Scheduled (con fecha) y Done.
   Cada plan tiene lugar, notas y quién lo propuso.
5. **Body** (menú): silueta humana que va iluminando sus partes como una ruleta, pero **siempre** termina
   en el pie y muestra "TODAY: SEND A FOOT PIC". Es una broma interna: el resultado está amañado
   a propósito, no es un bug.
6. **Finance** (menú): quién le debe a quién. Gastos con quién pagó y si se divide 50/50 o se debe completo,
   saldo neto, "Settle up" e historial.

## Comandos

- `npm run dev`, `npm run build`, `npm run lint`
