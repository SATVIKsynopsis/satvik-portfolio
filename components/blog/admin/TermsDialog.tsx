"use client";

import { useCallback, useState } from "react";
import type { ResourceRecord, Term, TermKind } from "@/lib/resources/types";
import { cn } from "@/lib/utils";
import { I } from "../icons";
import { Button, Dialog, Input, toast } from "../ui";
import { resourceApi } from "./api";

type Draft = { key: string; id?: string; name: string; description: string };
const TABS: { id: TermKind; label: string; one: string; hint: string }[] = [
  { id: "category", label: "Categories", one: "category", hint: "The topic filter on /resources. Every resource has one." },
  { id: "collection", label: "Collections", one: "collection", hint: "The sections the page is laid out in. Optional for each resource." },
];

const toDrafts = (terms: Term[], kind: TermKind): Draft[] => terms.filter((t) => t.kind === kind).map((t) => ({ key: t.id, id: t.id, name: t.name, description: t.description }));

/** Add, rename, reorder and remove categories and collections. Mount it only while open. */
export default function TermsDialog({ terms, resources, onSaved, onClose }: { terms: Term[]; resources: ResourceRecord[]; onSaved: (terms: Term[]) => void; onClose: () => void }) {
  const [kind, setKind] = useState<TermKind>("category");
  const [drafts, setDrafts] = useState({ category: toDrafts(terms, "category"), collection: toDrafts(terms, "collection") });
  const [touched, setTouched] = useState({ category: false, collection: false });
  const [busy, setBusy] = useState(false);
  const tab = TABS.find((t) => t.id === kind)!;
  const list = drafts[kind];
  // Dialog re-focuses its first field whenever onClose changes identity, so keep it stable.
  const close = useCallback(onClose, []); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (next: Draft[]) => {
    setDrafts((d) => ({ ...d, [kind]: next }));
    setTouched((t) => ({ ...t, [kind]: true }));
  };
  const edit = (i: number, patch: Partial<Draft>) => change(list.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const moveUp = (i: number) => change(list.map((t, j) => (j === i - 1 ? list[i] : j === i ? list[i - 1] : t)));
  const used = (id?: string) => (id ? resources.filter((r) => r.fields[kind] === id).length : 0);

  const save = async () => {
    setBusy(true);
    try {
      for (const t of TABS) {
        if (!touched[t.id]) continue;
        const { terms: next } = await resourceApi.saveTerms(t.id, drafts[t.id].map(({ id, name, description }) => ({ id, name, description })));
        onSaved(next);
        setDrafts((d) => ({ ...d, [t.id]: toDrafts(next, t.id) }));
        setTouched((x) => ({ ...x, [t.id]: false }));
      }
      toast("Saved", "success");
      onClose();
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={close}
      title="Categories and collections"
      width="max-w-2xl"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={busy} disabled={!touched.category && !touched.collection} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="flex gap-1" role="tablist" aria-label="Choose a list">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={kind === t.id}
            onClick={() => setKind(t.id)}
            className={cn("rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", kind === t.id ? "bg-fg text-bg" : "text-muted hover:bg-subtle hover:text-fg")}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mb-4 mt-3 text-sm text-muted">{tab.hint}</p>
      <ul className="space-y-2">
        {list.map((t, i) => {
          const n = used(t.id);
          return (
            <li key={t.key} className="flex items-start gap-1.5">
              <div className="flex-1 space-y-1.5">
                <Input value={t.name} onChange={(e) => edit(i, { name: e.target.value })} maxLength={60} placeholder="Name" aria-label={`Name of ${tab.one} ${i + 1}`} />
                {kind === "collection" && (
                  <Input value={t.description} onChange={(e) => edit(i, { description: e.target.value })} maxLength={300} placeholder="One-line description" aria-label={`Description of collection ${i + 1}`} className="text-muted" />
                )}
              </div>
              <span className="w-8 pt-2 text-right text-xs tabular-nums text-muted" title={`${n} ${n === 1 ? "resource" : "resources"}`}>
                {n}
              </span>
              <Button variant="ghost" className="px-2.5" disabled={i === 0} onClick={() => moveUp(i)} aria-label={`Move ${t.name || tab.one} up`}>
                <I.ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                className="px-2.5 hover:text-accent"
                disabled={n > 0}
                title={n > 0 ? "In use: move its resources first" : undefined}
                onClick={() => change(list.filter((_, j) => j !== i))}
                aria-label={`Remove ${t.name || tab.one}`}
              >
                <I.Trash className="h-4 w-4" />
              </Button>
            </li>
          );
        })}
      </ul>
      <Button size="sm" className="mt-4" onClick={() => change([...list, { key: crypto.randomUUID(), name: "", description: "" }])}>
        <I.Plus className="h-3.5 w-3.5" /> Add {tab.one}
      </Button>
    </Dialog>
  );
}
