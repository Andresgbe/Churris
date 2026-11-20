"use client";

import { useState, useTransition } from "react";
import type { Member, Plan } from "@/lib/types";
import { dateFromISO, formatLongDate } from "@/lib/format";
import { Fab } from "@/components/app-shell";
import { Sheet } from "@/components/sheet";
import { CheckIcon, ChevronDownIcon, PencilIcon, PinIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { deletePlan, setPlanDone } from "./actions";
import { PlanForm } from "./plan-form";

type Tab = "idea" | "scheduled" | "done";

const TABS: { key: Tab; label: string; empty: string }[] = [
  { key: "idea", label: "Ideas", empty: "No ideas yet. Add one." },
  { key: "scheduled", label: "Scheduled", empty: "Nothing scheduled." },
  { key: "done", label: "Done", empty: "Nothing done yet." },
];

function statusOf(p: Plan): Tab {
  if (p.done) return "done";
  return p.plan_date ? "scheduled" : "idea";
}

function sortFor(tab: Tab) {
  return (a: Plan, b: Plan) => {
    if (tab === "scheduled") return (a.plan_date ?? "").localeCompare(b.plan_date ?? "");
    if (tab === "done") return (b.plan_date ?? b.created_at).localeCompare(a.plan_date ?? a.created_at);
    return b.created_at.localeCompare(a.created_at);
  };
}

export function PlansView({
  plans,
  members,
  viewerEmail,
}: {
  plans: Plan[];
  members: Member[];
  viewerEmail: string;
}) {
  const [tab, setTab] = useState<Tab>(() => (plans.some((p) => statusOf(p) === "scheduled") ? "scheduled" : "idea"));
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ plan: Plan | null } | null>(null);

  const visible = plans.filter((p) => statusOf(p) === tab).sort(sortFor(tab));
  const nameOf = (email: string | null) => members.find((m) => m.email === email)?.name;

  return (
    <>
      <div role="tablist" aria-label="Plan status" className="grid grid-cols-3 gap-1 rounded-2xl bg-tile p-1">
        {TABS.map((t) => {
          const selected = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(t.key)}
              className={`min-h-10 rounded-xl text-sm font-bold ${selected ? "bg-surface shadow-sm" : ""}`}
            >
              {t.label}{" "}
              <span className="font-semibold text-muted">{plans.filter((p) => statusOf(p) === t.key).length}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="pt-4">
        {visible.length === 0 ? (
          <p className="py-10 text-center text-[15px] text-muted">{TABS.find((t) => t.key === tab)?.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {visible.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                expanded={openId === plan.id}
                suggestedBy={nameOf(plan.suggested_by)}
                onToggle={() => setOpenId(openId === plan.id ? null : plan.id)}
                onEdit={() => setForm({ plan })}
              />
            ))}
          </ul>
        )}
      </div>

      <Fab onClick={() => setForm({ plan: null })}>
        <PlusIcon size={20} />
        New plan
      </Fab>

      <Sheet open={form !== null} onClose={() => setForm(null)} title={form?.plan ? "Edit plan" : "New plan"}>
        {form && (
          <PlanForm
            key={form.plan?.id ?? "new"}
            plan={form.plan}
            members={members}
            viewerEmail={viewerEmail}
            onDone={(saved) => {
              setForm(null);
              if (saved) setTab(saved);
            }}
          />
        )}
      </Sheet>
    </>
  );
}

function PlanCard({
  plan,
  expanded,
  suggestedBy,
  onToggle,
  onEdit,
}: {
  plan: Plan;
  expanded: boolean;
  suggestedBy: string | undefined;
  onToggle: () => void;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const date = plan.plan_date ? dateFromISO(plan.plan_date) : null;
  const panelId = `plan-${plan.id}`;

  return (
    <li className={`card overflow-hidden ${pending ? "opacity-60" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full gap-3.5 p-4 text-left"
      >
        <span
          className={`flex h-14 w-13 shrink-0 flex-col items-center justify-center rounded-[14px] ${
            plan.done ? "bg-mint" : date ? "bg-sky" : "bg-peach"
          }`}
        >
          <span className="text-[11px] font-bold text-ink-soft uppercase">
            {date ? date.toLocaleDateString("en-US", { month: "short" }) : "Some"}
          </span>
          <span className="text-xl leading-tight font-extrabold">{date ? date.getDate() : "day"}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={`leading-snug font-bold ${plan.done ? "line-through" : ""}`}>{plan.title}</span>
          <span className="text-[13px] text-muted">
            {plan.plan_date ? formatLongDate(plan.plan_date) : "No date yet"}
          </span>
          {plan.place && (
            <span className="flex items-center gap-1.5 text-[13px] text-muted">
              <PinIcon size={14} className="shrink-0" />
              <span className="truncate">{plan.place}</span>
            </span>
          )}
        </span>
        <ChevronDownIcon size={18} className={`mt-1 shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <div id={panelId} className="flex flex-col gap-3 px-4 pb-4">
          {plan.notes && (
            <p className="rounded-xl bg-background px-3.5 py-3 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">
              {plan.notes}
            </p>
          )}
          {suggestedBy && <span className="text-[13px] text-muted">Suggested by {suggestedBy}</span>}
          {error && (
            <p role="alert" className="text-[13px] font-bold text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await setPlanDone(plan.id, !plan.done);
                  setError(res.error ?? null);
                })
              }
              className={`${plan.done ? "btn-secondary" : "btn-primary min-h-11"} flex-1 text-sm`}
            >
              {!plan.done && <CheckIcon size={16} />}
              {plan.done ? "Move back" : "Mark as done"}
            </button>
            <button type="button" onClick={onEdit} disabled={pending} aria-label={`Edit ${plan.title}`} className="icon-btn border border-line">
              <PencilIcon size={18} />
            </button>
            <button
              type="button"
              disabled={pending}
              aria-label={`Delete ${plan.title}`}
              onClick={() => {
                if (!confirm(`Delete "${plan.title}"?`)) return;
                startTransition(async () => {
                  const res = await deletePlan(plan.id);
                  if (res.error) setError(res.error);
                });
              }}
              className="icon-btn border border-line text-danger"
            >
              <TrashIcon size={18} />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
