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
  (usa `aria-pressed`), `.icon-btn`.
- **Tema claro/oscuro/sistema**: se guarda en `localStorage` (`src/lib/theme.ts`). Un script inline en
  `<head>` (root layout) pone `data-theme` en `<html>` antes de pintar; los tokens oscuros están en
  `:root[data-theme="dark"]`. **No uses colores fijos** (`bg-white`, `#hex`): usa tokens para que
  funcione en los dos temas. En SVG, con `style={{ fill: "var(--…)" }}`.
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
  - `0003_debts.sql`: `debts` (total, `debtor` = email de quien debe; el acreedor es el otro) y
    `debt_payments` (pagos parciales). Van **aparte** del balance de `expenses`. El servidor no deja
    pagar más de lo que falta.
  - `0004_member_nickname.sql`: deja a cada uno editar su `members.name` (la UI ya no lo usa).
  - `0005_notes_love_meter.sql`: `love_notes` (mensajes para el otro) y `love_meter` (1–5 corazones,
    una fila por persona por día; el "día" lo manda el teléfono según su zona horaria).
  - `0006_nicknames.sql`: `nicknames` — sobrenombres que **cada uno le pone al otro**. En Home, el
    saludo muestra uno al azar de los que te puso tu churri (o tu `members.name` si no hay).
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
  `body/`, `finance/`, `settings/` (sobrenombres para el otro y tema). Home además tiene
  `love-section.tsx` (nota para el otro y medidor de corazones). Las que tienen datos llevan `page.tsx` (server), `*-view.tsx` (client) y `actions.ts`.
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
5. **Send** (menú, ruta `/body`): silueta humana que va iluminando sus partes como una ruleta, pero **siempre** termina
   en el pie y muestra "TODAY: MANDA FOTO PIEC". Es una broma interna: el resultado está amañado
   a propósito, no es un bug.
6. **Finance** (menú): quién le debe a quién. Gastos con quién pagó y si se divide 50/50 o se debe completo,
   saldo neto, "Settle up" e historial. Además, **Debts**: deudas que se pagan por partes (p. ej. una
   computadora vendida), con barra de progreso, pagos con fecha y "Pay the rest".

## Comandos

- `npm run dev`, `npm run build`, `npm run lint`

## Flujo de entrega

- Siempre que el usuario pida un cambio, tras verificar (`tsc --noEmit` / `eslint`), hacer `git add`, `git commit` y `git push origin main` automáticamente sin pedir permiso previo.
