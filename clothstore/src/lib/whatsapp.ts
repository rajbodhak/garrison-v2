import { formatINR } from "./utils";

type MsgItem = { name: string; size: string; qty: number; price: number };

export function buildOrderMessage(o: {
  code: string;
  customerName: string;
  customerPhone: string;
  note?: string | null;
  totalAmount: number;
  items: MsgItem[];
}) {
  const lines = o.items.map(
    (i, idx) => `${idx + 1}. ${i.name} (${i.size}) x${i.qty} - ${formatINR(i.price * i.qty)}`
  );
  return [
    `*New Order ${o.code}*`,
    `Name: ${o.customerName}`,
    `Phone: ${o.customerPhone}`,
    "",
    ...lines,
    "",
    `*Total: ${formatINR(o.totalAmount)}*`,
    o.note ? `Note: ${o.note}` : "",
    "",
    "Please confirm availability and payment details.",
  ]
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n");
}

export function buildWhatsAppUrl(message: string) {
  const number = process.env.SHOP_WHATSAPP_NUMBER;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}