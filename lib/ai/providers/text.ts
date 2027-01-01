import type { TextInput, TextProvider, TextResult } from "@/lib/ai/types";

function modelOf(fallback: string): string {
  return process.env.TEXT_MODEL || fallback;
}

export class MockTextProvider implements TextProvider {
  readonly name = "mock";
  async complete(input: TextInput): Promise<TextResult> {
    const name = input.prompt.match(/Name:\s*(.+)/)?.[1]?.trim() || "this creator";
    const niche = input.prompt.match(/Niches:\s*(.+)/)?.[1]?.trim() || "fashion and beauty";
    return {
      provider: this.name,
      model: "mock",
      text: JSON.stringify({
        headline: `${niche} creator`,
        intro: `${name} creates ${niche} content for brands. The work, terms and a short brief form sit on this page.`,
        missing_info: [],
      }),
    };
  }
}

export class AnthropicTextProvider implements TextProvider {
  readonly name = "anthropic";
  async complete(input: TextInput): Promise<TextResult> {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("ANTHROPIC_API_KEY not set");
    const model = modelOf(process.env.ANTHROPIC_TEXT_MODEL || "claude-sonnet-5");
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: 800,
        system: input.system,
        messages: [{ role: "user", content: input.prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}`);
    const data = (await res.json()) as { content?: { text?: string }[] };
    const text = (data.content ?? []).map((b) => b.text ?? "").join("");
    return { text, provider: this.name, model };
  }
}

export class OpenAITextProvider implements TextProvider {
  readonly name = "openai";
  async complete(input: TextInput): Promise<TextResult> {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY not set");
    const model = modelOf("gpt-4.1-mini");
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return { text: data.choices?.[0]?.message?.content ?? "", provider: this.name, model };
  }
}

export class GeminiTextProvider implements TextProvider {
  readonly name = "gemini";
  async complete(input: TextInput): Promise<TextResult> {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error("GEMINI_API_KEY not set");
    const model = modelOf(process.env.GEMINI_TEXT_MODEL || "gemini-2.0-flash");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents: [{ role: "user", parts: [{ text: input.prompt }] }],
      }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return { text, provider: this.name, model };
  }
}

export class GrokTextProvider implements TextProvider {
  readonly name = "grok";
  async complete(input: TextInput): Promise<TextResult> {
    const key = process.env.XAI_API_KEY;
    if (!key) throw new Error("XAI_API_KEY not set");
    const model = modelOf("grok-2");
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Grok ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return { text: data.choices?.[0]?.message?.content ?? "", provider: this.name, model };
  }
}
