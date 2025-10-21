import { categorize } from "./categorizer.js";

function findCurrencyAndTotal(text: string) {
  // Find the *largest* currency-looking number near 'total/amount'
  const currencyRe = /(?:(USD|EUR|GBP|INR|AUD|CAD|SGD|€|£|₹|\$)\s?)?([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})|[0-9]+(?:\.[0-9]{2}))/gi;
  let matches: {cur: string, amt: number, idx: number}[] = [];
  let m;
  while ((m = currencyRe.exec(text)) !== null) {
    const cur = m[1] || (m[0].includes("€") ? "EUR" : m[0].includes("£") ? "GBP" : m[0].includes("$") ? "USD" : "");
    const amt = parseFloat(m[2].replace(/,/g,""));
    matches.push({ cur, amt, idx: m.index });
  }
  if (matches.length === 0) return { currency: "", total: 0 };

  // Bias towards amounts near "total", "amount", "grand total"
  const lower = text.toLowerCase();
  const weights = matches.map(m => {
    const window = lower.slice(Math.max(0, m.idx-40), m.idx+40);
    const hasTotalWord = /(grand\s+total|total|amount due|amount|charged)/i.test(window);
    const score = m.amt + (hasTotalWord ? 1000 : 0); // add bias
    return { ...m, score };
  });
  const best = weights.sort((a,b) => b.score - a.score)[0];
  return { currency: best.cur || "", total: best.amt };
}

function findDate(text: string) {
  const dateRe = /(\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b|\b\d{4}[\/-]\d{1,2}[\/-]\d{1,2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b)/i;
  const m = text.match(dateRe);
  return m ? m[0] : "";
}

function findMerchant(subject: string, fromAddress: string, text: string) {
  // Prefer From domain then subject's capitalized words
  const fromDomain = (fromAddress || "").split("@")[1]?.split(">")[0] || "";
  if (fromDomain) {
    const vendor = fromDomain.split(".")[0];
    if (vendor && vendor.length > 1) return vendor.charAt(0).toUpperCase() + vendor.slice(1);
  }
  const subjVendor = (subject || "").replace(/re:|fw:/gi,"").trim();
  if (subjVendor) return subjVendor.split("-")[0].slice(0, 40);
  // fallback: first line
  return text.split("\n")[0].slice(0,40);
}

export function heuristicExtract(payload: { subject?: string, from?: string, text: string }) {
  const text = payload.text || "";
  const merchant = findMerchant(payload.subject || "", payload.from || "", text);
  const dateStr = findDate(text);
  const { currency, total } = findCurrencyAndTotal(text);
  const category = categorize(merchant, text);

  // naive line items: up to 5 lines containing something like "x price"
  const lines = text.split(/\n|\r/).map(l => l.trim()).filter(Boolean);
  const items: any[] = [];
  const lineRe = /(.*?)(?:\s{2,}|\s-\s|\s\$)(\$?\d+(?:\.\d{2})?)/;
  for (const ln of lines.slice(0, 200)) {
    const m = ln.match(lineRe);
    if (m) items.push({ name: m[1].slice(0,80), price: parseFloat(m[2].replace(/[^0-9.]/g,"")) });
    if (items.length >= 8) break;
  }

  return {
    merchant, category, total, currency: currency || "USD", date: dateStr, items,
  };
}
