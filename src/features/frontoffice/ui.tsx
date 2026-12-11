"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, Modal, Tag, useDialogs } from "@/components/ui";
import { tr } from "@/lib/i18n";
import { fmtDate, lak, today } from "@/lib/format";
import {
  addDays, holds, nightsOf, useResAction, useSaveReservation,
  type FoState, type ResInput, type ResStatus, type Reservation, type Room, type RoomStatus,
} from "./api";

// ── Labels ──

export const roomStatusLabel = (s: RoomStatus) =>
  ({
    ready: tr("Ready", "ພ້ອມ"),
    dirty: tr("Dirty", "ຕ້ອງທຳຄວາມສະອາດ"),
    check: tr("Double check", "ລໍຖ້າກວດ"),
    ooo: tr("Out of order", "ເພ ຫຼື ສ້ອມແປງ"),
    closed: tr("Closed", "ປິດ"),
  })[s] ?? s;

export function RoomChip({ status }: { status: RoomStatus }) {
  return <span className={`room-chip rs-${status}`}>{roomStatusLabel(status)}</span>;
}

export const resStatusLabel = (s: ResStatus) =>
  ({
    confirmed: tr("Confirmed", "ຢືນຢັນແລ້ວ"),
    checked_in: tr("In house", "ເຂົ້າພັກຢູ່"),
    checked_out: tr("Checked out", "ອອກແລ້ວ"),
    cancelled: tr("Cancelled", "ຍົກເລີກ"),
  })[s] ?? s;

export function ResTag({ status }: { status: ResStatus }) {
  const kind = status === "checked_in" ? "ok" : status === "confirmed" ? "pending" : "muted";
  return <Tag kind={kind}>{resStatusLabel(status)}</Tag>;
}

export const payLabel = (m: string) =>
  ({
    cash: tr("Cash", "ເງິນສົດ"),
    card: tr("Card", "ບັດ"),
    qr: "QR",
    transfer: tr("Bank transfer", "ໂອນ"),
    company: tr("Bill to company", "ບິນບໍລິສັດ"),
    credit: tr("Bill to company", "ບິນບໍລິສັດ"),
  })[m] ?? m;

/** rooms free for every night of [inD, outD) — not booked (except `self`), not out of order or closed */
export function freeRooms(st: FoState, inD: string, outD: string, self?: string): Room[] {
  const n = nightsOf(inD, outD);
  return st.rooms.filter((rm) => {
    if (rm.status === "ooo") return false;
    if (rm.status === "closed" && rm.closed_until && inD < rm.closed_until) return false;
    for (let i = 0; i < n; i++) {
      const night = addDays(inD, i);
      if (st.reservations.some((r) => r.id !== self && r.room_id === rm.id && holds(r, night))) return false;
    }
    return true;
  });
}

const typeName = (st: FoState, id: string) => st.types.find((t) => t.id === id)?.name ?? "";

// ── New booking ──

export function BookingForm({ st, initial, onDone }: { st: FoState; initial?: { room_id?: string; check_in?: string }; onDone?: (id: string) => void }) {
  const dlg = useDialogs();
  const save = useSaveReservation();
  const start = initial?.check_in ?? st.today ?? today();
  const [f, setF] = useState<ResInput>({
    guest: "", phone: "", adults: 2, children: 0, room_id: initial?.room_id ?? "", check_in: start, check_out: addDays(start, 1),
    rate_plan: "Public Rate", source: "Walk-in", member_no: "", company_id: null, vip: false, breakfast: false, notes: "",
  });
  const set = <K extends keyof ResInput>(k: K, v: ResInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const free = useMemo(() => (f.check_out > f.check_in ? freeRooms(st, f.check_in, f.check_out) : []), [st, f.check_in, f.check_out]);
  const room = st.rooms.find((r) => r.id === f.room_id);
  const type = st.types.find((t) => t.id === room?.room_type_id);
  const plan = type?.plans.find((p) => p.name === f.rate_plan) ?? type?.plans.find((p) => p.is_base);
  const member = st.members.find((m) => m.no.toLowerCase() === f.member_no.trim().toLowerCase());
  const nights = nightsOf(f.check_in, f.check_out);
  const roomTotal = plan ? Math.round(nights * plan.price * (1 - (member?.disc_pct ?? 0) / 100)) : 0;
  const bfTotal = f.breakfast && type ? nights * type.breakfast : 0;
  const roomOK = !!room && free.some((r) => r.id === room.id);

  async function submit() {
    if (!f.guest.trim()) return dlg.error(tr("Enter the guest's name", "ໃສ່ຊື່ແຂກ"));
    if (!roomOK) return dlg.error(tr("Pick a room that is free for every night", "ເລືອກຫ້ອງທີ່ວ່າງທຸກຄືນ"));
    try {
      const res = await save.mutateAsync({ ...f, rate_plan: plan?.name ?? "Public Rate" });
      dlg.success(tr("Booked", "ຈອງແລ້ວ"), tr(`${f.guest} · room ${room?.room_no} · ${nights} night(s)`, `${f.guest} · ຫ້ອງ ${room?.room_no} · ${nights} ຄືນ`));
      onDone?.(res.id);
      setF((x) => ({ ...x, guest: "", phone: "", notes: "", member_no: "", vip: false }));
    } catch (e) {
      dlg.error(tr("Could not book", "ຈອງບໍ່ສຳເລັດ"), e);
    }
  }

  return (
    <div className="fo-stack">
      <div className="land-row">
        <Field label={tr("Guest name", "ຊື່ແຂກ")} grow={2}>
          <input value={f.guest} onChange={(e) => set("guest", e.target.value)} placeholder={tr("e.g. Somsak P.", "ເຊັ່ນ ສົມສັກ")} />
        </Field>
        <Field label={tr("Phone", "ເບີໂທ")}>
          <input value={f.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label={tr("Adults", "ຜູ້ໃຫຍ່")} style={{ maxWidth: 90 }}>
          <input type="number" min={1} value={f.adults} onChange={(e) => set("adults", Math.max(1, +e.target.value))} />
        </Field>
        <Field label={tr("Children", "ເດັກ")} style={{ maxWidth: 90 }}>
          <input type="number" min={0} value={f.children} onChange={(e) => set("children", Math.max(0, +e.target.value))} />
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("Check-in", "ເຂົ້າ")}>
          <input type="date" value={f.check_in} onChange={(e) => e.target.value && setF((x) => ({ ...x, check_in: e.target.value, check_out: x.check_out > e.target.value ? x.check_out : addDays(e.target.value, 1) }))} />
        </Field>
        <Field label={tr("Check-out", "ອອກ")}>
          <input type="date" value={f.check_out} min={addDays(f.check_in, 1)} onChange={(e) => e.target.value && set("check_out", e.target.value)} />
        </Field>
        <Field label={tr("Room (free for every night)", "ຫ້ອງ (ວ່າງທຸກຄືນ)")} grow={2}>
          <select value={f.room_id} onChange={(e) => set("room_id", e.target.value)}>
            <option value="">{tr(`— ${free.length} free —`, `— ວ່າງ ${free.length} ຫ້ອງ —`)}</option>
            {st.types.map((t) => {
              const list = free.filter((r) => r.room_type_id === t.id);
              return list.length ? (
                <optgroup key={t.id} label={t.name}>
                  {list.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.room_no} · {t.name}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </select>
        </Field>
        <Field label={tr("Rate", "ລາຄາ")} grow={2}>
          <select value={plan?.name ?? ""} onChange={(e) => set("rate_plan", e.target.value)} disabled={!type}>
            {(type?.plans ?? []).map((p) => (
              <option key={p.id} value={p.name}>
                {p.name} · {lak(p.price)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="land-row">
        <Field label={tr("Source", "ແຫຼ່ງຈອງ")}>
          <select value={f.source} onChange={(e) => set("source", e.target.value)}>
            {st.sources.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tr("Member code", "ລະຫັດສະມາຊິກ")} hint={member ? tr(`${member.name} · −${member.disc_pct}%`, `${member.name} · ຫຼຸດ ${member.disc_pct}%`) : undefined}>
          <input value={f.member_no} onChange={(e) => set("member_no", e.target.value)} />
        </Field>
        <Field label={tr("Company (bills to)", "ບໍລິສັດ (ອອກບິນ)")}>
          <select value={f.company_id ?? ""} onChange={(e) => set("company_id", e.target.value || null)}>
            <option value="">—</option>
            {st.companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <label className="check-inline">
          <input type="checkbox" checked={f.breakfast} onChange={(e) => set("breakfast", e.target.checked)} /> {tr("Breakfast", "ອາຫານເຊົ້າ")}
        </label>
        <label className="check-inline">
          <input type="checkbox" checked={f.vip} onChange={(e) => set("vip", e.target.checked)} /> VIP
        </label>
      </div>
      <Field label={tr("Notes", "ໝາຍເຫດ")}>
        <input value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <div className="land-row fo-total">
        <span>
          {type ? `${typeName(st, type.id)} · ` : ""}
          {tr(`${nights} night(s)`, `${nights} ຄືນ`)} · {tr("room", "ຫ້ອງ")} {lak(roomTotal)}
          {bfTotal > 0 && ` · ${tr("breakfast", "ອາຫານເຊົ້າ")} ${lak(bfTotal)}`}
        </span>
        <button type="button" className="mini-btn primary" disabled={save.isPending} onClick={submit}>
          {tr("+ Book", "+ ຈອງ")}
        </button>
      </div>
    </div>
  );
}

// ── One booking: change dates / room, check in, cancel, open the folio ──

export function ResModal({ st, res, onClose }: { st: FoState; res: Reservation | null; onClose: () => void }) {
  return (
    <Modal open={!!res} onClose={onClose} title={res ? `${res.res_no} · ${res.guest}` : ""} wide>
      {res && <ResEditor key={res.id} st={st} res={res} onClose={onClose} />}
    </Modal>
  );
}

function ResEditor({ st, res, onClose }: { st: FoState; res: Reservation; onClose: () => void }) {
  const dlg = useDialogs();
  const save = useSaveReservation();
  const act = useResAction();
  const live = res.status === "confirmed" || res.status === "checked_in";
  const [inD, setIn] = useState(res.check_in);
  const [outD, setOut] = useState(res.check_out);
  const [roomId, setRoom] = useState(res.room_id ?? "");
  const [notes, setNotes] = useState(res.notes);
  const [vip, setVip] = useState(res.vip);
  const [keep, setKeep] = useState(true);
  const free = useMemo(() => (outD > inD ? freeRooms(st, inD, outD, res.id) : []), [st, inD, outD, res.id]);
  const newType = st.rooms.find((r) => r.id === roomId)?.room_type_id;
  const typeChange = !!newType && newType !== res.room_type_id;

  async function saveChange() {
    try {
      await save.mutateAsync({
        id: res.id, guest: res.guest, phone: res.phone, adults: res.adults, children: res.children, room_id: roomId, check_in: inD, check_out: outD,
        rate_plan: res.rate_plan, source: res.source, member_no: res.member_no, company_id: res.company_id, vip, breakfast: res.breakfast, notes, keep_rate: keep,
      });
      dlg.success(tr("Booking changed", "ປ່ຽນການຈອງແລ້ວ"), res.res_no);
      onClose();
    } catch (e) {
      dlg.error(tr("Could not change", "ປ່ຽນບໍ່ສຳເລັດ"), e);
    }
  }
  async function run(action: "cancel" | "checkin" | "checkout") {
    const ask = { cancel: tr("Cancel this booking?", "ຍົກເລີກການຈອງນີ້?"), checkin: tr("Check the guest in now?", "ເຊັກອິນແຂກດຽວນີ້?"), checkout: tr("Check the guest out now?", "ເຊັກເອົາແຂກດຽວນີ້?") }[action];
    if (!window.confirm(ask)) return;
    try {
      await act.mutateAsync({ id: res.id, action });
      dlg.success(tr("Done", "ສຳເລັດ"), `${res.res_no} · ${res.guest}`);
      onClose();
    } catch (e) {
      dlg.error(tr("Could not do that", "ເຮັດບໍ່ໄດ້"), e);
    }
  }

  return (
    <div className="fo-stack">
      <div className="stat-row"><span>{tr("Status", "ສະຖານະ")}</span><ResTag status={res.status} /></div>
      <div className="stat-row"><span>{tr("Room", "ຫ້ອງ")}</span><b>{res.room_no || "—"} · {typeName(st, res.room_type_id)}{res.upgraded ? ` · ${tr("upgraded", "ອັບເກຣດ")}` : ""}</b></div>
      <div className="stat-row"><span>{tr("Stay", "ພັກ")}</span><b>{fmtDate(res.check_in)} → {fmtDate(res.check_out)} · {tr(`${nightsOf(res.check_in, res.check_out)} night(s)`, `${nightsOf(res.check_in, res.check_out)} ຄືນ`)}</b></div>
      <div className="stat-row"><span>{tr("Rate", "ລາຄາ")}</span><b>{res.rate_plan} · {lak(res.rate)}{res.disc_pct ? ` · −${res.disc_pct}%` : ""}{res.breakfast ? ` · ${tr("breakfast", "ອາຫານເຊົ້າ")}` : ""}</b></div>
      <div className="stat-row"><span>{tr("Source", "ແຫຼ່ງຈອງ")}</span><b>{res.source}{res.company ? ` · ${res.company}` : ""}{res.member_no ? ` · ${res.member_no}` : ""}</b></div>
      <div className="stat-row"><span>{tr("Folio", "ບັນຊີແຂກ")}</span><b className="mono">{lak(res.total)} · {tr("paid", "ຈ່າຍແລ້ວ")} {lak(res.paid)}</b></div>
      {live && (
        <>
          <h4 style={{ marginTop: 14 }}>{tr("Change the booking", "ປ່ຽນການຈອງ")}</h4>
          <div className="land-row">
            <Field label={tr("Check-in", "ເຂົ້າ")}>
              <input type="date" value={inD} disabled={res.status === "checked_in"} onChange={(e) => e.target.value && setIn(e.target.value)} />
            </Field>
            <Field label={tr("Check-out", "ອອກ")}>
              <input type="date" value={outD} min={addDays(inD, 1)} onChange={(e) => e.target.value && setOut(e.target.value)} />
            </Field>
            <Field label={tr("Room", "ຫ້ອງ")} grow={2}>
              <select value={roomId} onChange={(e) => setRoom(e.target.value)}>
                {st.types.map((t) => {
                  const list = free.filter((r) => r.room_type_id === t.id);
                  return list.length ? (
                    <optgroup key={t.id} label={t.name}>
                      {list.map((r) => (
                        <option key={r.id} value={r.id}>{r.room_no} · {t.name}</option>
                      ))}
                    </optgroup>
                  ) : null;
                })}
              </select>
            </Field>
          </div>
          {typeChange && (
            <label className="check-inline">
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> {tr("Keep the booked rate (free upgrade)", "ຄົງລາຄາເກົ່າ (ອັບເກຣດຟຣີ)")}
            </label>
          )}
          <div className="land-row">
            <Field label={tr("Notes", "ໝາຍເຫດ")} grow={3}>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <label className="check-inline">
              <input type="checkbox" checked={vip} onChange={(e) => setVip(e.target.checked)} /> VIP
            </label>
          </div>
        </>
      )}
      <div className="fo-actions" style={{ marginTop: 12, justifyContent: "flex-end" }}>
        <Link href={`/front-office/folio?res=${res.id}`} className="mini-btn">{tr("🧾 Folio", "🧾 ບັນຊີແຂກ")}</Link>
        {res.status === "confirmed" && (
          <>
            <button type="button" className="mini-btn danger" onClick={() => run("cancel")} disabled={act.isPending}>{tr("Cancel booking", "ຍົກເລີກການຈອງ")}</button>
            <button type="button" className="mini-btn" onClick={() => run("checkin")} disabled={act.isPending || res.check_in > st.today}>{tr("🔑 Check in", "🔑 ເຊັກອິນ")}</button>
          </>
        )}
        {res.status === "checked_in" && (
          <button type="button" className="mini-btn" onClick={() => run("checkout")} disabled={act.isPending}>{tr("Check out", "ເຊັກເອົາ")}</button>
        )}
        {live && (
          <button type="button" className="mini-btn primary" onClick={saveChange} disabled={save.isPending || !roomId}>{tr("Save changes", "ບັນທຶກການປ່ຽນ")}</button>
        )}
      </div>
    </div>
  );
}
