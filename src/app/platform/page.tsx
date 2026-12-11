"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LangToggle, tr } from "@/lib/i18n";
import { errorToLao } from "@/lib/errorsLo";
import { Table } from "@/components/ui";

type Lic = { pos: boolean; pms: boolean; accounting: boolean; hr: boolean; food: boolean };
type Prop = Lic & { id: string; name: string; active: boolean };
type Biz = { id: string; name: string; slug: string; properties: Prop[] };

const SYSTEMS: [keyof Lic, string][] = [["pos", "POS"], ["pms", "PMS"], ["accounting", "Accounting"], ["hr", "HR"], ["food", "Food Solution"]];
const UNLOCKS = (): [string, string][] => [
  ["POS", tr("Cashier, Cashier Manager, Kitchen, F&B Manager, Inventory, Purchasing", "ແຄັດເຊຍ, ຫົວໜ້າແຄັດເຊຍ, ຄົວ, ຜູ້ຈັດການ F&B, ສາງ, ຈັດຊື້")],
  ["PMS", tr("Front Office, Housekeeping, rooms performance", "ໜ້າເຄົາເຕີ, ແມ່ບ້ານ, ຜົນງານຫ້ອງພັກ")],
  ["Accounting", tr("Accountant, Accountant Assistant, CFO", "ບັນຊີ, ຜູ້ຊ່ວຍບັນຊີ, CFO")],
  ["HR", tr("HR Manager, HR approvals for the GM", "ຜູ້ຈັດການ HR, ການອະນຸມັດ HR ຂອງ GM")],
  ["Food Solution", tr("Ordering from the Yorsys central kitchen", "ສັ່ງຈາກຄົວກາງ Yorsys")],
];

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/platform/${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg: string = data?.error ?? `Request failed (${res.status})`;
    throw Object.assign(new Error(tr(msg, errorToLao(msg))), { status: res.status });
  }
  return data as T;
}

/** v249 Super Admin "Property licensing": which Yorsys systems each property has paid for. */
export default function PlatformConsole() {
  const [state, setState] = useState<"loading" | "login" | "in">("loading");
  const [list, setList] = useState<Biz[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    try {
      setList(await call<Biz[]>("GET", "licenses"));
      setState("in");
    } catch (e) {
      if ((e as { status?: number }).status === 401) setState("login");
      else setMsg((e as Error).message);
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the server
    load();
  }, [load]);

  if (state === "loading") return <div className="login-wrap"><p className="hint">…</p></div>;
  if (state === "login") return <div className="login-wrap"><Login onDone={load} /></div>;
  return (
    <div className="platform">
      <header className="platform-head">
        <div>
          <div className="page-kicker">{tr("Developer console", "ຄອນໂຊນນັກພັດທະນາ")}</div>
          <h1>Yorsys <span>Super Admin</span></h1>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <LangToggle />
          <button type="button" className="mini-btn" onClick={async () => { await call("POST", "auth/logout"); setState("login"); }}>{tr("Sign out", "ອອກຈາກລະບົບ")}</button>
        </div>
      </header>
      <p className="lede">{tr("Yorsys is separate systems — POS, PMS, Accounting and HR (plus Food Solution). Turn each one on per property by what it has paid for. A system no property has stays hidden, whatever the local Admin sets.", "Yorsys ແບ່ງເປັນລະບົບ — POS, PMS, ບັນຊີ ແລະ HR (ແລະ Food Solution). ເປີດແຕ່ລະລະບົບຕາມທີ່ແຕ່ລະຣີສອດຈ່າຍ. ລະບົບທີ່ບໍ່ມີຣີສອດໃດຈ່າຍ ຈະຖືກເຊື່ອງ ບໍ່ວ່າ Admin ຈະຕັ້ງແນວໃດ.")}</p>
      {msg && <p className="form-error">{msg}</p>}
      {list.map((b) => <BizCard key={b.id} b={b} reload={load} />)}
      <div className="card">
        <h3 className="dash-h">{tr("What each system unlocks", "ແຕ່ລະລະບົບ ເປີດຫຍັງ")}</h3>
        <ul className="attn-list">
          {UNLOCKS().map(([k, v]) => (
            <li key={k}><span className="attn-icon info" aria-hidden>🔐</span><div className="attn-text"><b>{k}</b><span>{v}</span></div></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await call("POST", "auth/login", { username, password });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }
  return (
    <form className="login-card" onSubmit={submit}>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}><LangToggle onLight /></div>
      <div className="login-mark">Y</div>
      <h1>Yorsys</h1>
      <div className="sub">{tr("Super Admin — developer console", "Super Admin — ຄອນໂຊນນັກພັດທະນາ")}</div>
      {error && <div className="form-error">{error}</div>}
      <div className="field">
        <label htmlFor="user">{tr("Username", "ຊື່ຜູ້ໃຊ້")}</label>
        <input id="user" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
      </div>
      <div className="field">
        <label htmlFor="pw">{tr("Password", "ລະຫັດຜ່ານ")}</label>
        <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </div>
      <button className="signin-btn" type="submit" disabled={busy}>{busy ? "…" : tr("Sign in", "ເຂົ້າລະບົບ")}</button>
    </form>
  );
}

function BizCard({ b, reload }: { b: Biz; reload: () => void }) {
  const [draft, setDraft] = useState<Record<string, Prop>>(() => Object.fromEntries(b.properties.map((p) => [p.id, p])));
  const [busy, setBusy] = useState("");
  const [name, setName] = useState("");
  const [add, setAdd] = useState<Lic>({ pos: true, pms: false, accounting: false, hr: false, food: false });
  const [note, setNote] = useState("");
  const set = (id: string, patch: Partial<Prop>) => setDraft((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
  async function save(p: Prop) {
    setBusy(p.id);
    setNote("");
    try {
      const d = draft[p.id];
      await call("PUT", `properties/${p.id}/license`, { pos: d.pos, pms: d.pms, accounting: d.accounting, hr: d.hr, food: d.food, active: d.active });
      setNote(tr(`${p.name} licensing saved`, `ບັນທຶກໃບອະນຸຍາດ ${p.name} ແລ້ວ`));
      reload();
    } catch (e) {
      setNote((e as Error).message);
    }
    setBusy("");
  }
  async function addProp() {
    setNote("");
    try {
      await call("POST", `businesses/${b.id}/licensed-property`, { name, ...add });
      setName("");
      setNote(tr(`${name} added`, `ເພີ່ມ ${name} ແລ້ວ`));
      reload();
    } catch (e) {
      setNote((e as Error).message);
    }
  }
  return (
    <div className="card">
      <h3 className="dash-h">{b.name} <span className="mono">{b.slug}</span></h3>
      <Table head={[tr("Property", "ຣີສອດ"), ...SYSTEMS.map(([, l]) => l), tr("Status", "ສະຖານະ"), ""]}>
        {b.properties.map((p) => {
          const d = draft[p.id] ?? p;
          return (
            <tr key={p.id}>
              <td><b>{p.name}</b></td>
              {SYSTEMS.map(([k]) => (
                <td key={k} style={{ textAlign: "center" }}>
                  <input type="checkbox" aria-label={`${p.name} ${k}`} checked={d[k]} onChange={(e) => set(p.id, { [k]: e.target.checked })} />
                </td>
              ))}
              <td>
                <select className="inline-input" value={d.active ? "1" : "0"} onChange={(e) => set(p.id, { active: e.target.value === "1" })}>
                  <option value="1">{tr("Active", "ໃຊ້ງານ")}</option>
                  <option value="0">{tr("Suspended", "ລະງັບ")}</option>
                </select>
              </td>
              <td style={{ textAlign: "right" }}>
                <button type="button" className="mini-btn primary" disabled={busy === p.id} onClick={() => save(p)}>{tr("Save", "ບັນທຶກ")}</button>
              </td>
            </tr>
          );
        })}
      </Table>
      <div className="land-row" style={{ alignItems: "flex-end", marginTop: 12 }}>
        <div className="field" style={{ flex: 2 }}>
          <label>{tr("New property", "ຣີສອດໃໝ່")}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Champa Riverside Resort", "ເຊັ່ນ Champa Riverside Resort")} />
        </div>
        <div className="chip-row" style={{ marginBottom: 12 }}>
          {SYSTEMS.map(([k, l]) => (
            <label key={k} className="check-row" style={{ margin: 0 }}><input type="checkbox" checked={add[k]} onChange={(e) => setAdd({ ...add, [k]: e.target.checked })} /> {l}</label>
          ))}
        </div>
        <button type="button" className="submit-btn" style={{ width: "auto", marginBottom: 12 }} disabled={!name.trim()} onClick={addProp}>+ {tr("Add property", "ເພີ່ມຣີສອດ")}</button>
      </div>
      {note && <p className="hint">{note}</p>}
    </div>
  );
}
