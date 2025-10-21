import axios from "axios";

export async function openAIExtract(text: string) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const resp = await axios.post("https://api.openai.com/v1/chat/completions", {
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You extract fields from receipts: merchant, date (ISO if possible), total (number), currency (ISO 4217), tax(optional), tip(optional), items (array of {name, price}). Return only valid JSON."},
        { role: "user", content: text.slice(0, 12000) }
      ],
      temperature: 0.0,
      response_format: { type: "json_object" }
    }, {
      headers: { Authorization: `Bearer ${key}` }
    });
    return resp.data.choices?.[0]?.message?.content || null;
  } catch (e) {
    return null;
  }
}
