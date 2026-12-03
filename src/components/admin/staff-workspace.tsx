"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ASSIGNABLE_ROLES, roleLabel, type AdminRole, type AssignableRole } from "@/lib/admin/permissions";

type Staff = { id: number; email: string; displayName: string; role: string; active: boolean };

export function StaffWorkspace({ initial }: { initial: Staff[] }) {
  const router = useRouter();
  const [staff, setStaff] = useState(initial);
  const [form, setForm] = useState({ email: "", displayName: "", role: "manager" as AssignableRole, password: "" });
  const [message, setMessage] = useState("");

  async function create(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await response.json() as { staff?: Staff[]; message?: string };
    setMessage(response.ok ? "Staff account created." : data.message || "Could not create that account.");
    if (data.staff) { setStaff(data.staff); setForm({ email: "", displayName: "", role: "manager", password: "" }); router.refresh(); }
  }
  async function toggle(member: Staff) {
    const response = await fetch("/api/admin/staff", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: member.id, active: !member.active }) });
    const data = await response.json() as { staff?: Staff[]; message?: string };
    setMessage(response.ok ? "Staff access updated." : data.message || "Could not update that account.");
    if (data.staff) setStaff(data.staff);
  }

  return <div className="space-y-6"><form className="admin-panel admin-form" onSubmit={(event) => void create(event)}><p className="admin-kicker">OWNER ONLY</p><h2>Add a staff account</h2><div className="admin-page-meta"><input className="admin-input" required type="email" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}/><input className="admin-input" required placeholder="Name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })}/><select className="admin-input" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as AssignableRole })}>{ASSIGNABLE_ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}</select><input className="admin-input" required minLength={8} type="password" placeholder="Temporary password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })}/></div><button className="admin-primary" type="submit">Create account</button>{message ? <p className="admin-feedback">{message}</p> : null}</form><section className="admin-panel"><div className="admin-table">{staff.map((member) => <div key={member.id}><b>{member.displayName}</b><span>{member.email} · {roleLabel(member.role as AdminRole)}</span><button className="admin-quiet" type="button" onClick={() => void toggle(member)}>{member.active ? "Deactivate" : "Activate"}</button></div>)}</div></section></div>;
}
