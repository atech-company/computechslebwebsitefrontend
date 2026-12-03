import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { listActivity } from "@/lib/admin/documents";

export default async function ActivityPage() {
  const gate = await allowWorkspace("activity");
  if (!gate.allowed) return <AccessDenied workspace="Activity" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const events = await listActivity();
  return <div className="admin-content"><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">AUDIT</p><h2>Activity</h2></div></div>{events.length ? <div className="admin-table">{events.map((event) => <div key={event.id}><b>{event.action}</b><span>{event.actor} · {event.targetType} {event.targetId}</span><strong>{new Date(event.createdAt).toLocaleString()}</strong></div>)}</div> : <p className="admin-empty">No staff actions have been recorded yet.</p>}</section></div>;
}
