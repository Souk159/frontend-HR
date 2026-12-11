import { tr } from "@/lib/i18n";
import type { ShellGroup, ShellItem } from "@/components/shell/WorkspaceShell";

/** Inventory sidebar, grouped as in prototype v249. */
export function inventoryGroups(): ShellGroup[] {
  return [
    { id: "home", label: tr("Overview", "ພາບລວມ") },
    { id: "stock", label: tr("Stock", "ສະຕັອກ") },
    { id: "move", label: tr("Goods in & out", "ຮັບ-ສົ່ງສິນຄ້າ") },
    { id: "buy", label: tr("Buying", "ການຈັດຊື້") },
    { id: "acc", label: tr("To accounting", "ສົ່ງໃຫ້ບັນຊີ") },
    { id: "daily", label: tr("Daily", "ປະຈຳວັນ") },
  ];
}

export function inventoryNav(): ShellItem[] {
  return [
    { href: "/inventory/dashboard", label: tr("Dashboard", "ໜ້າຫຼັກ"), group: "home" },
    { href: "/inventory/stock", label: tr("Stock levels", "ລະດັບສິນຄ້າ"), group: "stock" },
    { href: "/inventory/count", label: tr("Stock count", "ນັບສະຕັອກ"), group: "stock" },
    { href: "/inventory/imbalance", label: tr("Stock imbalance", "ສະຕັອກບໍ່ກົງກັນ"), group: "stock" },
    { href: "/inventory/expiry", label: tr("Expired & damaged", "ໝົດອາຍຸ ແລະ ເສຍຫາຍ"), group: "stock" },
    { href: "/inventory/items", label: tr("Item catalog", "ລາຍການສິນຄ້າ"), group: "stock" },
    { href: "/inventory/receive", label: tr("Receive goods", "ຮັບສິນຄ້າ"), group: "move" },
    { href: "/inventory/send", label: tr("Send goods", "ສົ່ງສິນຄ້າ"), group: "move" },
    { href: "/inventory/waiting", label: tr("Waiting to receive", "ລໍຖ້າຮັບເຂົ້າສາງ"), group: "move" },
    { href: "/inventory/history", label: tr("Receive & send history", "ປະຫວັດການຮັບ-ສົ່ງ"), group: "move" },
    { href: "/inventory/plans", label: tr("Procurement plans", "ແຜນຈັດຊື້"), group: "buy" },
    { href: "/inventory/order", label: tr("Order from suppliers", "ສັ່ງຊື້ຈາກຜູ້ສະໜອງ"), group: "buy" },
    { href: "/inventory/bill", label: tr("Create bill", "ສ້າງໃບບິນ"), group: "buy" },
    { href: "/inventory/payments", label: tr("Payment status", "ສະຖານະການຈ່າຍເງິນ"), group: "buy" },
    { href: "/inventory/costs", label: tr("Send cost to Accountant", "ສົ່ງຕົ້ນທຶນໃຫ້ບັນຊີ"), group: "acc" },
    { href: "/inventory/todo", label: tr("To-do list", "ລາຍການວຽກ"), group: "daily" },
    { href: "/inventory/notifications", label: tr("Team notifications", "ການແຈ້ງເຕືອນທີມ"), group: "daily" },
  ];
}
