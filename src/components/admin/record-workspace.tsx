"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Field = { name: string; label: string; kind?: "text" | "textarea" };

export function RecordWorkspace({ kind, records, fields, createLabel, lockedStatus }: { kind: "channel" | "campaign" | "collection" | "setting"; records: Array<{ key: string; title: string; status: string; body: Record<string, string> }>; fields: Field[]; createLabel?: string; lockedStatus?: string }) {
  const router = useRouter();
  const [items, setItems] = useState(records);
  const [key, setKey] = useState(records[0]?.key || "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const current = items.find((item) => item.key === key) || items[0];

  function update(name: string, value: string) {
    setItems((list) => list.map((item) => item.key === current?.key ? { ...item, body: { ...item.body, [name]: value } } : item));
  }
  async function save(status: string) {
    if (!current) return;
    const response = await fetch("/api/admin/documents", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, key: current.key, title: current.title || title, status: lockedStatus || status, body: current.body }) });
    const data = await response.json() as { message?: string };
    setMessage(response.ok ? "Saved." : data.message || "Could not save.");
    if (response.ok) router.refresh();
  }
  function add() {
    const next = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (next.length < 2) { setMessage("Use a name with at least two letters."); return; }
    setItems((list) => [...list, { key: next, title, status: "draft", body: Object.fromEntries(fields.map((field) => [field.name, field.name === "locale" ? "both" : field.name === "href" ? "/shop" : ""])) }]);
    setKey(next);
    setTitle("");
  }

  async function remove() {
    if (!current || (kind !== "campaign" && kind !== "collection")) return;
    if (!window.confirm(`Delete “${current.title || current.key}”? This cannot be undone.`)) return;
    setDeleting(true);
    setMessage("");
    const response = await fetch("/api/admin/documents", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, key: current.key }),
    });
    const data = await response.json() as { message?: string };
    setDeleting(false);
    if (!response.ok) {
      setMessage(data.message || "Could not delete this record.");
      return;
    }
    const nextItems = items.filter((item) => item.key !== current.key);
    setItems(nextItems);
    setKey(nextItems[0]?.key || "");
    setMessage("Deleted.");
    router.refresh();
  }

  return <div className="space-y-5"><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">{kind.toUpperCase()}</p><h2>{current?.title || "Nothing saved yet"}</h2></div>{lockedStatus ? <button className="admin-primary" onClick={() => void save(lockedStatus)}>Save</button> : <div className="flex gap-2">{createLabel && current ? <button className="admin-danger" disabled={deleting} onClick={() => void remove()}>{deleting ? "Deleting" : "Delete"}</button> : null}<button className="admin-quiet" onClick={() => void save("draft")}>Save draft</button><button className="admin-primary" onClick={() => void save(kind === "campaign" ? "scheduled" : "published")}>{kind === "campaign" ? "Schedule" : "Publish"}</button></div>}</div>{items.length ? <div className="admin-page-meta"><select className="admin-input" value={current?.key || ""} onChange={(event) => setKey(event.target.value)}>{items.map((item) => <option key={item.key} value={item.key}>{item.title || item.key} · {item.status}</option>)}</select></div> : null}<div className="admin-form">{fields.map((field) => <label key={field.name}>{field.label}{field.kind === "textarea" ? <textarea className="admin-input" value={current?.body[field.name] || ""} onChange={(event) => update(field.name, event.target.value)}/> : <input className="admin-input" value={current?.body[field.name] || ""} onChange={(event) => update(field.name, event.target.value)}/>}</label>)}</div>{message ? <p className="admin-feedback">{message}</p> : null}{lockedStatus ? <p className="admin-empty">Live connections stay off. Saving a note does not call the external platform.</p> : null}</section>{createLabel ? <section className="admin-panel admin-form"><h2>{createLabel}</h2><div className="flex gap-2"><input className="admin-input" value={title} placeholder="Name" onChange={(event) => setTitle(event.target.value)}/><button className="admin-quiet" type="button" onClick={add}>Add</button></div></section> : null}</div>;
}
