import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { RecordWorkspace } from "@/components/admin/record-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { listDocuments } from "@/lib/admin/documents";
import { CHANNELS } from "@/lib/admin/theme";

export default async function ChannelsPage() {
  const gate = await allowWorkspace("channels");
  if (!gate.allowed) return <AccessDenied workspace="Sales channels" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const saved = await listDocuments("channel");
  const records = CHANNELS.map((channel) => {
    const document = saved.find((item) => item.key === channel.key);
    const note = document?.body && typeof document.body === "object" && "note" in document.body ? String(document.body.note || "") : "";
    return { key: channel.key, title: channel.name, status: "disconnected", body: { note } };
  });
  return <div className="admin-content space-y-4"><section className="admin-panel"><p className="admin-kicker">NOT CONNECTED</p><h2>Channel requirements</h2><div className="admin-table">{CHANNELS.map((channel) => <div key={channel.key}><b>{channel.name}</b><span>{channel.detail}</span><strong>Off</strong></div>)}</div></section><RecordWorkspace kind="channel" lockedStatus="disconnected" records={records} fields={[{ name: "note", label: "Internal note", kind: "textarea" }]} /></div>;
}
