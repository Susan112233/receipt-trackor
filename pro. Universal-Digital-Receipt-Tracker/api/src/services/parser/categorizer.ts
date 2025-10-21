export function categorize(vendor: string, text: string): string {
  const blob = `${vendor} ${text}`.toLowerCase();

  const rules: [string, string[]][] = [
    ["Food & Dining", ["uber eats", "doordash", "grubhub", "restaurant", "coffee", "starbucks", "mcdonald", "kfc", "pizza"]],
    ["Groceries", ["supermarket", "grocery", "whole foods", "kroger", "tesco", "walmart", "aldi", "carrefour"]],
    ["Shopping", ["amazon", "order #", "shop", "store", "retail", "fashion", "clothes", "apparel"]],
    ["Transportation", ["uber", "lyft", "taxi", "ride", "metro", "bus", "train", "airbnb experiences"]],
    ["Travel", ["airlines", "hotel", "booking.com", "expedia", "airbnb", "ticket", "boarding"]],
    ["Utilities", ["electric", "power", "water", "gas bill", "internet", "broadband", "utility", "bill"]],
    ["Rent", ["rent", "landlord", "lease"]],
    ["Entertainment", ["netflix", "spotify", "hulu", "game", "cinema", "theatre", "eventbrite"]],
    ["Health", ["pharmacy", "clinic", "hospital", "dental", "optical"]],
    ["Education", ["tuition", "course", "udemy", "coursera"]]
  ];

  for (const [cat, keys] of rules) {
    if (keys.some(k => blob.includes(k))) return cat;
  }
  return "Other";
}
