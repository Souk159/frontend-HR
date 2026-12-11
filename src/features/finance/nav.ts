import { tr } from "@/lib/i18n";
import type { ShellGroup, ShellItem } from "@/components/shell/WorkspaceShell";

/** Finance sidebar, grouped as in prototype v249. */
export function financeGroups(): ShellGroup[] {
  return [
    { id: "home", label: tr("Overview", "ພາບລວມ") },
    { id: "record", label: tr("Record", "ບັນທຶກ") },
    { id: "reports", label: tr("Reports", "ລາຍງານ") },
    { id: "checks", label: tr("Money owed & checks", "ໜີ້ ແລະ ການກວດສອບ") },
    { id: "cfo", label: "CFO" },
    { id: "settings", label: tr("Settings", "ການຕັ້ງຄ່າ") },
  ];
}

export type AssistantPages = { assets: boolean; costs: boolean; projects: boolean };

/** assistant: the Accountant Assistant only adds, on the pages granted to them. */
export function financeNav(assistant: AssistantPages | null, role = ""): ShellItem[] {
  const all: (ShellItem & { page?: keyof AssistantPages })[] = [
    { href: "/finance/dashboard", label: tr("Dashboard", "ໜ້າຫຼັກ"), group: "home" },
    { href: "/finance/cfo", label: tr("CFO dashboard", "ໜ້າຫຼັກ CFO"), group: "home" },
    { href: "/finance/costs", label: tr("Cost entry", "ບັນທຶກຕົ້ນທຶນ"), group: "record", page: "costs" },
    { href: "/finance/revenue", label: tr("Revenue entry", "ບັນທຶກລາຍຮັບ"), group: "record" },
    { href: "/finance/projects", label: tr("Project cost", "ຕົ້ນທຶນໂຄງການ"), group: "record", page: "projects" },
    { href: "/finance/assets", label: tr("Asset register", "ທະບຽນຊັບສິນ"), group: "record", page: "assets" },
    { href: "/finance/income", label: tr("Income statement", "ງົບກຳໄລຂາດທຶນ"), group: "reports" },
    { href: "/finance/sales", label: tr("Sell history", "ປະຫວັດການຂາຍ"), group: "reports" },
    { href: "/finance/performance", label: tr("Selling performance", "ຜົນການຂາຍ"), group: "reports" },
    { href: "/finance/cash", label: tr("Cash vs. transfer", "ເງິນສົດ ແລະ ເງິນໂອນ"), group: "reports" },
    { href: "/finance/total-assets", label: tr("Total assets", "ຊັບສິນທັງໝົດ"), group: "reports" },
    { href: "/finance/credit", label: tr("Credit & companies", "ສິນເຊື່ອ ແລະ ບໍລິສັດ"), group: "checks" },
    { href: "/finance/bill-requests", label: tr("Bill change requests", "ຄຳຂໍແກ້ໄຂໃບບິນ"), group: "checks" },
    { href: "/finance/close", label: tr("Month-end close", "ປິດບັນຊີປະຈຳເດືອນ"), group: "checks" },
    { href: "/finance/audit", label: tr("Audit log", "ບັນທຶກກວດສອບ"), group: "checks" },
    { href: "/finance/cfo-bills", label: tr("Credit & cash bills", "ໃບບິນສິນເຊື່ອ ແລະ ເງິນສົດ"), group: "cfo" },
    { href: "/finance/cfo-spent", label: tr("Money spent", "ເງິນທີ່ໃຊ້ຈ່າຍ"), group: "cfo" },
    { href: "/finance/cfo-received", label: tr("Money received", "ເງິນທີ່ໄດ້ຮັບ"), group: "cfo" },
    { href: "/finance/cfo-cash", label: tr("Count cash", "ນັບເງິນສົດ"), group: "cfo" },
    { href: "/finance/notifications", label: tr("Team notifications", "ການແຈ້ງເຕືອນທີມ"), group: "settings" },
    { href: "/finance/settings", label: tr("Bank, tax & prices", "ທະນາຄານ, ອາກອນ ແລະ ລາຄາ"), group: "settings" },
    { href: "/finance/assistants", label: tr("Assistant access", "ສິດຜູ້ຊ່ວຍ"), group: "settings" },
  ];
  const cfoView = ["cfo", "owner", "admin"].includes(role);
  const list = all.filter((n) => (!assistant || (n.page && assistant[n.page])) && (n.href !== "/finance/cfo" || cfoView));
  // v249: the CFO's home is the CFO dashboard
  if (role === "cfo") list.sort((a, b) => (a.href === "/finance/cfo" ? -1 : b.href === "/finance/cfo" ? 1 : 0));
  return list;
}
