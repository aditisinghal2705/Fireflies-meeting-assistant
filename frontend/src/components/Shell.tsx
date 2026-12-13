"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Icon from "./Icon";
import { Avatar } from "./Avatar";
import NewMeetingModal from "./NewMeetingModal";
import { useToast } from "./Toast";

const ShellCtx = createContext<{ openNewMeeting: () => void }>({ openNewMeeting: () => {} });
export const useShell = () => useContext(ShellCtx);

const NAV = [
  { href: "/", label: "Meetings", icon: "list" },
  { href: "/tasks", label: "Tasks", icon: "tasks" },
  { href: "/search", label: "Search", icon: "search" },
];
const SOON = [
  { href: "/coming-soon/soundbites", label: "Soundbites", icon: "bookmark" },
  { href: "/coming-soon/analytics", label: "Analytics", icon: "chart" },
  { href: "/coming-soon/integrations", label: "Integrations", icon: "plug" },
  { href: "/coming-soon/team", label: "Team", icon: "users" },
];

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [showNew, setShowNew] = useState(false);
  const [menu, setMenu] = useState<"profile" | "bell" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [q, setQ] = useState("");
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => { setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light"); }, []);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setMenu(null); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  useEffect(() => setMenu(null), [path]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* ignore */ }
  }
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/meetings") : path.startsWith(href));
  const soon = () => toast("Coming soon — this is a placeholder in the demo", "info");

  return (
    <ShellCtx.Provider value={{ openNewMeeting: () => setShowNew(true) }}>
      <aside className="sidebar">
        <Link href="/" className="brand"><span className="brand-mark"><span /></span>Fireflies</Link>
        <button className="btn primary" style={{ justifyContent: "center", marginBottom: 8 }} onClick={() => setShowNew(true)}>
          <Icon name="plus" size={16} /> Add meeting
        </button>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => <Link key={n.href} href={n.href} className={active(n.href) ? "active" : ""}><Icon name={n.icon} />{n.label}</Link>)}
          <div className="nav-label">Coming soon</div>
          {SOON.map((n) => <Link key={n.href} href={n.href} className={path === n.href ? "active" : ""}><Icon name={n.icon} />{n.label}</Link>)}
          <div className="nav-label">Account</div>
          <Link href="/settings" className={path.startsWith("/settings") ? "active" : ""}><Icon name="settings" />Settings</Link>
        </nav>
        <div className="sidebar-foot">
          <b>Notetaker bot</b>
          <p>Auto-join Zoom, Meet and Teams calls.</p>
          <button className="btn sm" onClick={soon}>Invite bot</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <form className="topbar-search" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) router.push(`/search?q=${encodeURIComponent(q.trim())}`); }}>
            <Icon name="search" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all meetings and transcripts" aria-label="Search all meetings" />
          </form>
          <div className="topbar-spacer" />
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle dark mode" title="Toggle dark mode"><Icon name={theme === "dark" ? "sun" : "moon"} /></button>
          <div className="menu-wrap" ref={wrap}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <button className="icon-btn" aria-label="Notifications" onClick={() => setMenu(menu === "bell" ? null : "bell")}>
                <Icon name="bell" /><span className="badge-dot" />
              </button>
              <button className="icon-btn" style={{ width: 40 }} aria-label="Profile menu" onClick={() => setMenu(menu === "profile" ? null : "profile")}>
                <Avatar name="Alex Morgan" size={30} />
              </button>
            </div>
            {menu === "bell" && (
              <div className="menu" style={{ minWidth: 300 }}>
                <div className="menu-head"><b>Notifications</b></div>
                <div className="note">Summary ready for Q1 Product Roadmap Planning<small>Yesterday</small></div>
                <div className="note">Marcus Lee assigned you an action item<small>2 days ago</small></div>
                <div className="note">Weekly digest: 4 open action items<small>Monday</small></div>
              </div>
            )}
            {menu === "profile" && (
              <div className="menu">
                <div className="menu-head"><b>Alex Morgan</b><small>alex@example.com</small></div>
                <Link href="/settings"><Icon name="user" size={16} /> Profile</Link>
                <Link href="/settings"><Icon name="settings" size={16} /> Settings</Link>
                <button onClick={soon}><Icon name="users" size={16} /> Switch workspace</button>
                <button className="danger" onClick={soon}><Icon name="logout" size={16} /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
      {showNew && <NewMeetingModal onClose={() => setShowNew(false)} />}
    </ShellCtx.Provider>
  );
}
