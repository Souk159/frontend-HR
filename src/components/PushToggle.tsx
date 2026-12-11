"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { tr } from "@/lib/i18n";
import { useDialogs } from "@/components/ui";
import { NavIcon } from "@/features/hr/NavIcon";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const b64ToBytes = (b64: string) => {
  const s = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(s);
  return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
};

const isIOS = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () =>
  typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

async function currentSub() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return reg ? reg.pushManager.getSubscription() : null;
}

/** WhatsApp-style pop-ups on this phone / computer: approvals waiting, HR reminders, team updates. */
export function PushToggle() {
  const dlg = useDialogs();
  const [st, setSt] = useState<State>("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setSt(isIOS() && !standalone() ? "ios-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setSt("denied");
      const sub = await currentSub().catch(() => null);
      if (sub) {
        // keep the server's copy fresh (the user may have signed in as someone else)
        api.post("/push/subscribe", sub.toJSON()).catch(() => {});
        setSt("on");
      } else setSt("off");
    })();
  }, []);

  async function turnOn() {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setSt(perm === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const { key } = await api.get<{ key: string }>("/push/key");
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
      await api.post("/push/subscribe", sub.toJSON());
      await api.post("/push/test", { endpoint: sub.endpoint });
      setSt("on");
    } catch (e) {
      dlg.error(tr("Could not turn notifications on", "ເປີດແຈ້ງເຕືອນບໍ່ໄດ້"), e);
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const sub = await currentSub();
      if (sub) {
        await api.post("/push/unsubscribe", { endpoint: sub.endpoint }).catch(() => {});
        await sub.unsubscribe();
      }
      setSt("off");
    } finally {
      setBusy(false);
    }
  }

  function click() {
    if (busy) return;
    if (st === "off") return void turnOn();
    if (st === "on") {
      if (window.confirm(tr("Turn off pop-up notifications on this device?", "ປິດແຈ້ງເຕືອນໃນເຄື່ອງນີ້?"))) void turnOff();
      return;
    }
    if (st === "ios-install")
      return dlg.success(
        tr("Add Yorsys to your Home Screen first", "ເພີ່ມ Yorsys ໃສ່ໜ້າຈໍຫຼັກກ່ອນ"),
        tr(
          "On iPhone, notifications work from the installed app: tap Share ⬆ → “Add to Home Screen”, open Yorsys from the new icon, then tap 🔔 again.",
          "ໃນ iPhone ແຈ້ງເຕືອນເຮັດວຽກຈາກແອັບທີ່ຕິດຕັ້ງ: ກົດ ແບ່ງປັນ ⬆ → “Add to Home Screen”, ເປີດ Yorsys ຈາກໄອຄອນໃໝ່, ແລ້ວກົດ 🔔 ອີກຄັ້ງ.",
        ),
      );
    if (st === "denied")
      return dlg.error(
        tr("Notifications are blocked", "ແຈ້ງເຕືອນຖືກບລັອກ"),
        new Error(tr("Allow notifications for this site in the phone / browser settings, then try again.", "ອະນຸຍາດແຈ້ງເຕືອນໃຫ້ເວັບນີ້ ໃນການຕັ້ງຄ່າໂທລະສັບ / browser ແລ້ວລອງໃໝ່.")),
      );
    if (st === "unsupported") dlg.error(tr("Not supported", "ບໍ່ຮອງຮັບ"), new Error(tr("This browser can't show pop-up notifications.", "browser ນີ້ສະແດງແຈ້ງເຕືອນບໍ່ໄດ້.")));
  }

  if (st === "loading") return null;
  const label =
    st === "on" ? tr("Pop-up notifications: on (tap to turn off)", "ແຈ້ງເຕືອນ: ເປີດຢູ່ (ກົດເພື່ອປິດ)") : tr("Turn on pop-up notifications", "ເປີດແຈ້ງເຕືອນໃນໂທລະສັບ");
  return (
    <button type="button" className={`side-icon-btn push-toggle ${st}`} onClick={click} disabled={busy} title={label} aria-label={label}>
      <NavIcon name={st === "on" ? "bellOn" : "bellOff"} size={18} />
    </button>
  );
}
