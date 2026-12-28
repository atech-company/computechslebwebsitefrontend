"use client";

import { useState } from "react";
import { CheckCircle2, Database, Gauge, Globe2, KeyRound, LoaderCircle, PlugZap, RefreshCw, Server, ShieldCheck, Store, XCircle } from "lucide-react";
import type { CommerceSource, ConnectionResult, StoreControlAdminView, StoreControlSettings } from "@/lib/admin/store-control";

const providers: Array<{ key: CommerceSource; title: string; detail: string; icon: typeof Store }> = [
  { key: "woocommerce", title: "WooCommerce", detail: "Products, orders, checkout, inventory, and customers from WordPress.", icon: Store },
  { key: "shopify", title: "Shopify", detail: "Show products published to Shopify’s Storefront API. Customers buy through Shopify.", icon: Globe2 },
  { key: "database", title: "Custom admin", detail: "Show published products from this dashboard. Use WhatsApp orders or catalog-only mode.", icon: Database },
];

type SecretName = keyof StoreControlAdminView["secrets"];

function initialForm(initial: StoreControlAdminView): StoreControlSettings {
  return {
    primarySource: initial.primarySource,
    writeTargets: initial.writeTargets,
    syncOnSave: initial.syncOnSave,
    cacheSeconds: initial.cacheSeconds,
    staleWhileRevalidate: initial.staleWhileRevalidate,
    wooUrl: initial.wooUrl,
    wooConsumerKey: "",
    wooConsumerSecret: "",
    wooMediaUsername: initial.wooMediaUsername,
    wooMediaApplicationPassword: "",
    shopifyDomain: initial.shopifyDomain,
    shopifyAdminAccessToken: "",
    shopifyStorefrontAccessToken: "",
    shopifyApiVersion: initial.shopifyApiVersion,
    databaseCurrency: initial.databaseCurrency,
    databaseCheckout: initial.databaseCheckout,
    aiApiKey: "",
    aiModel: initial.aiModel,
  };
}

export function StoreControlWorkspace({ initial }: { initial: StoreControlAdminView }) {
  const [form, setForm] = useState(() => initialForm(initial));
  const [secrets, setSecrets] = useState(initial.secrets);
  const [clearAiKey, setClearAiKey] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<CommerceSource | "openrouter" | null>(null);
  const [results, setResults] = useState<Partial<Record<CommerceSource | "openrouter", ConnectionResult>>>({});

  function selectPrimary(source: CommerceSource) {
    setForm((current) => ({ ...current, primarySource: source, writeTargets: current.writeTargets.includes(source) ? current.writeTargets : [...current.writeTargets, source] }));
  }

  function toggleTarget(source: CommerceSource) {
    setForm((current) => {
      const selected = current.writeTargets.includes(source);
      if (selected && (source === current.primarySource || current.writeTargets.length === 1)) return current;
      return { ...current, writeTargets: selected ? current.writeTargets.filter((item) => item !== source) : [...current.writeTargets, source] };
    });
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings/store-control", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, clearAiApiKey: clearAiKey }) });
      const data = await response.json() as { settings?: StoreControlAdminView; message?: string };
      if (!response.ok || !data.settings) return setMessage(data.message || "Could not save store settings.");
      setSecrets(data.settings.secrets);
      setClearAiKey(false);
      setForm(initialForm(data.settings));
      setMessage(data.message || "Store control settings saved.");
    } catch {
      setMessage("Could not reach the settings server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function test(provider: CommerceSource | "openrouter") {
    setTesting(provider);
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings/store-control", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider }) });
      const data = await response.json() as { result?: ConnectionResult; message?: string };
      if (data.result) setResults((current) => ({ ...current, [provider]: data.result }));
      if (!response.ok && !data.result) setMessage(data.message || "Connection test failed.");
    } catch {
      setMessage("Could not reach the settings server. Please try again.");
    } finally {
      setTesting(null);
    }
  }

  function configured(name: SecretName) {
    return secrets[name] ? <span className="admin-secret-state is-set"><ShieldCheck size={13}/> Configured</span> : <span className="admin-secret-state"><KeyRound size={13}/> Not configured</span>;
  }

  return (
    <section id="store-control" className="admin-store-control">
      <div className="admin-control-hero">
        <div><p className="admin-kicker">COMMERCE CONTROL CENTER</p><h2>Store connections and data source</h2><p>Choose where catalog data comes from, where product updates are written, and how aggressively the storefront caches data.</p></div>
        <button className="admin-primary" disabled={saving} onClick={() => void save()}>{saving ? <LoaderCircle size={15} className="animate-spin"/> : <RefreshCw size={15}/>} {saving ? "Saving…" : "Save configuration"}</button>
      </div>

      {message ? <p className="admin-feedback admin-control-feedback">{message}</p> : null}

      <div className="admin-control-grid">
        <section className="admin-panel admin-control-panel is-wide">
          <div className="admin-control-title"><span><Server size={18}/></span><div><h3>Primary data source</h3><p>Save to switch the storefront and dashboard product catalog. Order and customer records stay with WooCommerce.</p></div></div>
          <div className="admin-provider-grid">{providers.map((provider) => <button type="button" key={provider.key} aria-pressed={form.primarySource === provider.key} className={form.primarySource === provider.key ? "admin-provider-card is-selected" : "admin-provider-card"} onClick={() => selectPrimary(provider.key)}><provider.icon size={22}/><b>{provider.title}</b><small>{provider.detail}</small><i>{form.primarySource === provider.key ? <CheckCircle2 size={17}/> : null}</i></button>)}</div>
        </section>

        <section className="admin-panel admin-control-panel">
          <div className="admin-control-title"><span><RefreshCw size={18}/></span><div><h3>Write-through stores</h3><p>Choose where product saves should be synchronized.</p></div></div>
          <div className="admin-target-list">{providers.map((provider) => <label key={provider.key}><input type="checkbox" checked={form.writeTargets.includes(provider.key)} disabled={provider.key === form.primarySource} onChange={() => toggleTarget(provider.key)}/><span><b>{provider.title}</b><small>{provider.key === form.primarySource ? "Required primary target" : "Mirror product updates"}</small></span></label>)}</div>
          <label className="admin-check-row"><input type="checkbox" checked={form.syncOnSave} onChange={(event) => setForm({ ...form, syncOnSave: event.target.checked })}/><span><b>Synchronize automatically after every product save</b><small>Failed secondary writes are reported without hiding the successful primary save.</small></span></label>
        </section>

        <section className="admin-panel admin-control-panel">
          <div className="admin-control-title"><span><Gauge size={18}/></span><div><h3>Storefront performance</h3><p>Fast cached reads with immediate invalidation after updates.</p></div></div>
          <label>Catalog cache<select className="admin-input" value={form.cacheSeconds} onChange={(event) => setForm({ ...form, cacheSeconds: Number(event.target.value) })}><option value="15">15 seconds · near real-time</option><option value="30">30 seconds · very fresh</option><option value="60">1 minute · recommended</option><option value="120">2 minutes · balanced</option><option value="300">5 minutes · fastest</option><option value="900">15 minutes · maximum cache</option></select></label>
          <label className="admin-check-row"><input type="checkbox" checked={form.staleWhileRevalidate} onChange={(event) => setForm({ ...form, staleWhileRevalidate: event.target.checked })}/><span><b>Serve cached data while refreshing</b><small>Prevents slow external APIs from delaying the storefront.</small></span></label>
        </section>

        <section className="admin-panel admin-control-panel is-wide">
          <div className="admin-control-title"><span><Store size={18}/></span><div><h3>WooCommerce</h3><p>Environment values are fallbacks. Saving here creates encrypted database overrides.</p></div><button className="admin-quiet" disabled={testing === "woocommerce"} onClick={() => void test("woocommerce")}><PlugZap size={14}/>{testing === "woocommerce" ? "Testing…" : "Test connection"}</button></div>
          <div className="admin-connection-fields"><label className="full">WordPress / WooCommerce URL<input className="admin-input" type="url" value={form.wooUrl} onChange={(event) => setForm({ ...form, wooUrl: event.target.value })}/></label><label>Consumer key {configured("wooConsumerKey")}<input className="admin-input" type="password" value={form.wooConsumerKey} onChange={(event) => setForm({ ...form, wooConsumerKey: event.target.value })} placeholder={secrets.wooConsumerKey ? "Leave blank to keep saved key" : "ck_…"}/></label><label>Consumer secret {configured("wooConsumerSecret")}<input className="admin-input" type="password" value={form.wooConsumerSecret} onChange={(event) => setForm({ ...form, wooConsumerSecret: event.target.value })} placeholder={secrets.wooConsumerSecret ? "Leave blank to keep saved secret" : "cs_…"}/></label><label>WordPress media username<input className="admin-input" value={form.wooMediaUsername} onChange={(event) => setForm({ ...form, wooMediaUsername: event.target.value })} placeholder="WordPress administrator username"/></label><label>WordPress application password {configured("wooMediaApplicationPassword")}<input className="admin-input" type="password" value={form.wooMediaApplicationPassword} onChange={(event) => setForm({ ...form, wooMediaApplicationPassword: event.target.value })} placeholder={secrets.wooMediaApplicationPassword ? "Leave blank to keep saved password" : "xxxx xxxx xxxx xxxx xxxx xxxx"}/></label></div>
          <p className="admin-control-note">The media credentials send product images directly to WordPress Media Library. Create an application password in WordPress → Users → Profile → Application Passwords.</p>
          <ConnectionStatus result={results.woocommerce}/>
        </section>

        <section className="admin-panel admin-control-panel is-wide">
          <div className="admin-control-title"><span><Globe2 size={18}/></span><div><h3>Shopify</h3><p>Use the myshopify.com domain. Tokens are encrypted and never returned to the browser.</p></div><button className="admin-quiet" disabled={testing === "shopify"} onClick={() => void test("shopify")}><PlugZap size={14}/>{testing === "shopify" ? "Testing…" : "Test connection"}</button></div>
          <div className="admin-connection-fields"><label>Store domain<input className="admin-input" value={form.shopifyDomain} onChange={(event) => setForm({ ...form, shopifyDomain: event.target.value })} placeholder="your-store.myshopify.com"/></label><label>API version<input className="admin-input" value={form.shopifyApiVersion} onChange={(event) => setForm({ ...form, shopifyApiVersion: event.target.value })} placeholder="2026-07"/></label><label>Admin API access token {configured("shopifyAdminAccessToken")}<input className="admin-input" type="password" value={form.shopifyAdminAccessToken} onChange={(event) => setForm({ ...form, shopifyAdminAccessToken: event.target.value })} placeholder={secrets.shopifyAdminAccessToken ? "Leave blank to keep saved token" : "shpat_…"}/></label><label>Storefront access token {configured("shopifyStorefrontAccessToken")}<input className="admin-input" type="password" value={form.shopifyStorefrontAccessToken} onChange={(event) => setForm({ ...form, shopifyStorefrontAccessToken: event.target.value })} placeholder={secrets.shopifyStorefrontAccessToken ? "Leave blank to keep saved token" : "Public Storefront token"}/></label></div>
          <ConnectionStatus result={results.shopify}/>
          <p className="admin-control-note">Use the public Storefront API token for the catalog. Publish the products to both the token’s sales channel and Online Store so shoppers can buy them. The Admin API token enables product management in this dashboard.</p>
        </section>

        <section className="admin-panel admin-control-panel is-wide" id="ai-settings">
          <div className="admin-control-title"><span><KeyRound size={18}/></span><div><h3>Computechs AI assistant</h3><p>Control the technology assistant on the storefront. The OpenRouter key is encrypted and never returned to the browser.</p></div><button type="button" className="admin-quiet" disabled={testing === "openrouter"} onClick={() => void test("openrouter")}><PlugZap size={14}/>{testing === "openrouter" ? "Testing…" : "Test key"}</button></div>
          <div className="admin-connection-fields">
            <label>OpenRouter API key {clearAiKey ? <span className="admin-secret-state">Will be removed on save</span> : configured("aiApiKey")}<input className="admin-input" type="password" autoComplete="new-password" value={form.aiApiKey} onChange={(event) => { setClearAiKey(false); setForm({ ...form, aiApiKey: event.target.value }); }} placeholder={secrets.aiApiKey ? "Leave blank to keep saved key" : "sk-or-v1-…"} /></label>
            <label>Model ID<input className="admin-input" value={form.aiModel} onChange={(event) => setForm({ ...form, aiModel: event.target.value })} placeholder="google/gemini-2.5-flash" /></label>
          </div>
          {secrets.aiApiKey ? <button type="button" className="admin-quiet" onClick={() => { setClearAiKey(true); setForm({ ...form, aiApiKey: "" }); }}>Remove key on save</button> : null}
          <p className="admin-control-note">Paste a standard OpenRouter inference key, then save configuration before testing. The assistant answers technology questions and uses the selected catalog source for product suggestions.</p>
          <button type="button" className="admin-primary" disabled={saving} onClick={() => void save()}>{saving ? <LoaderCircle size={15} className="animate-spin"/> : <RefreshCw size={15}/>} {saving ? "Saving…" : "Save configuration"}</button>
          <ConnectionStatus result={results.openrouter}/>
        </section>

        <section className="admin-panel admin-control-panel">
          <div className="admin-control-title"><span><Database size={18}/></span><div><h3>Internal database</h3><p>A pure dashboard-managed catalog.</p></div><button className="admin-quiet" disabled={testing === "database"} onClick={() => void test("database")}><PlugZap size={14}/>{testing === "database" ? "Testing…" : "Test"}</button></div>
          <label>Currency<input className="admin-input" maxLength={3} value={form.databaseCurrency} onChange={(event) => setForm({ ...form, databaseCurrency: event.target.value.toUpperCase() })}/></label>
          <label>Checkout behavior<select className="admin-input" value={form.databaseCheckout} onChange={(event) => setForm({ ...form, databaseCheckout: event.target.value as StoreControlSettings["databaseCheckout"] })}><option value="whatsapp">WhatsApp order requests</option><option value="disabled">Catalog only</option></select></label>
          <ConnectionStatus result={results.database}/>
        </section>

        <section className="admin-panel admin-control-panel">
          <div className="admin-control-title"><span><KeyRound size={18}/></span><div><h3>Environment fallback</h3><p>Deployment variables detected without exposing their values.</p></div></div>
          <div className="admin-env-list">{Object.entries(initial.envFallbacks).map(([name, exists]) => <div key={name}><code>{name}</code><span className={exists ? "is-set" : ""}>{exists ? <CheckCircle2 size={14}/> : <XCircle size={14}/>} {exists ? "Set" : "Not set"}</span></div>)}</div>
        </section>
      </div>
    </section>
  );
}

function ConnectionStatus({ result }: { result?: ConnectionResult }) {
  if (!result) return null;
  return <div className={result.ok ? "admin-connection-result is-ok" : "admin-connection-result is-error"}>{result.ok ? <CheckCircle2 size={17}/> : <XCircle size={17}/>}<span><b>{result.label}</b><small>{result.detail} · {result.latencyMs} ms</small></span></div>;
}
