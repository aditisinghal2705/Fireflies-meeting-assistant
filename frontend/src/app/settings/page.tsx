"use client";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { useToast } from "@/components/Toast";

type Section = "profile" | "notifications" | "integrations" | "appearance" | "billing";
const SECTIONS: [Section, string][] = [["profile", "Profile"], ["notifications", "Notifications"], ["integrations", "Integrations"], ["appearance", "Appearance"], ["billing", "Plans & billing"]];

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button className={`switch ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label} onClick={onClick} />;
}

export default function SettingsPage() {
  const toast = useToast();
  const [section, setSection] = useState<Section>("profile");
  const [name, setName] = useState("Alex Morgan");
  const [email] = useState("alex@example.com");
  const [notif, setNotif] = useState({ summary: true, tasks: true, digest: false });
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);

  function setTheme(d: boolean) {
    setDark(d);
    document.documentElement.dataset.theme = d ? "dark" : "light";
    try { localStorage.setItem("theme", d ? "dark" : "light"); } catch { /* ignore */ }
  }
  const soon = () => toast("Coming soon — placeholder in this demo", "info");

  return (
    <>
      <div className="page-head"><div><h1>Settings</h1><p>Manage your profile and preferences. Most options are placeholders.</p></div></div>
      <div className="settings-grid">
        <div className="settings-nav">{SECTIONS.map(([k, l]) => <button key={k} className={section === k ? "active" : ""} onClick={() => setSection(k)}>{l}</button>)}</div>
        <div className="card settings-card">
          {section === "profile" && (<>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 20 }}><Avatar name={name || "A"} size={56} />
              <div><b style={{ fontSize: 16 }}>{name}</b><div style={{ color: "var(--muted)" }}>{email}</div></div></div>
            <div className="field"><label htmlFor="s-name">Full name</label><input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field"><label htmlFor="s-email">Email</label><input id="s-email" className="input" value={email} disabled /><small>Authentication is mocked; you’re always signed in as the default user.</small></div>
            <button className="btn primary" onClick={() => toast("Profile saved (demo only)")}>Save changes</button>
          </>)}
          {section === "notifications" && (<>
            <h3 style={{ marginBottom: 6 }}>Email notifications</h3>
            {([["summary", "Meeting summary ready", "Get notified when notes are generated."], ["tasks", "Action item assigned to me", "Know when someone gives you a task."], ["digest", "Weekly digest", "A Monday recap of last week’s meetings."]] as const).map(([k, t, d]) => (
              <div key={k} className="toggle-row"><div><b>{t}</b><small>{d}</small></div>
                <Toggle on={notif[k]} label={t} onClick={() => { setNotif({ ...notif, [k]: !notif[k] }); toast("Preference saved"); }} /></div>))}
          </>)}
          {section === "integrations" && (<>
            <h3 style={{ marginBottom: 6 }}>Integrations</h3>
            {["Zoom", "Google Meet", "Microsoft Teams", "Google Calendar", "Slack", "Salesforce"].map((n) => (
              <div key={n} className="toggle-row"><div><b>{n}</b><small>Coming soon</small></div><button className="btn sm" onClick={soon}>Connect</button></div>))}
          </>)}
          {section === "appearance" && (<>
            <h3 style={{ marginBottom: 6 }}>Appearance</h3>
            <div className="toggle-row"><div><b>Dark mode</b><small>Easier on the eyes at night.</small></div><Toggle on={dark} label="Dark mode" onClick={() => setTheme(!dark)} /></div>
          </>)}
          {section === "billing" && (<><h3>Plans & billing</h3><p style={{ color: "var(--muted)" }}>You’re on the demo plan. Billing is a placeholder.</p><button className="btn" onClick={soon}>Upgrade</button></>)}
        </div>
      </div>
    </>
  );
}
