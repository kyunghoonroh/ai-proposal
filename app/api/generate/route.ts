import { NextRequest } from "next/server";
import { DEFAULT_PROPOSAL_PROMPT } from "@/lib/prompt";

export const runtime = "nodejs";
export const maxDuration = 60;

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchPage(url: string): Promise<{ title: string; text: string }> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; AI-Proposal-Bot/0.1; +https://example.com)",
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`페이지 요청 실패: ${res.status}`);
  const html = await res.text();
  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : "";
  const text = stripHtml(html).slice(0, 12000);
  return { title, text };
}

export async function POST(req: NextRequest) {
  try {
    const { url, prompt } = (await req.json()) as {
      url?: string;
      prompt?: string;
    };
    if (!url || !/^https?:\/\//i.test(url)) {
      return Response.json({ error: "유효한 URL이 필요합니다." }, { status: 400 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL || "anthropic/claude-opus-4.1";
    if (!apiKey) {
      return Response.json({ error: "OPENROUTER_API_KEY 누락" }, { status: 500 });
    }

    const page = await fetchPage(url);

    const systemPrompt = (prompt || DEFAULT_PROPOSAL_PROMPT).trim();
    const userContent = `# 소스 URL
${url}

# 페이지 제목
${page.title}

# 페이지 본문(요약 전)
${page.text}`;

    const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AI Proposal",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        temperature: 0.4,
      }),
    });

    if (!orRes.ok) {
      const errText = await orRes.text();
      return Response.json(
        { error: `OpenRouter 오류: ${orRes.status}`, detail: errText.slice(0, 500) },
        { status: 502 }
      );
    }

    const data = await orRes.json();
    const content: string =
      data?.choices?.[0]?.message?.content ?? "생성된 내용이 비어 있습니다.";

    return Response.json({
      proposal: content,
      meta: { title: page.title, model },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return Response.json({ error: msg }, { status: 500 });
  }
}
