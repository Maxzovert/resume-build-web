import { GoogleGenerativeAI } from '@google/generative-ai';

function buildPrompt(items, jobDescription) {
  const numbered = items
    .map((item, i) => `[${i + 1}] ${item.content}`)
    .join('\n');

  return `You are an expert ATS (Applicant Tracking System) resume optimizer. Optimize the following resume bullet points to better align with the target job description.

TARGET JOB DESCRIPTION:
---
${jobDescription}
---

CURRENT RESUME BULLET POINTS:
${numbered}

RULES:
- Naturally incorporate relevant keywords and skills from the job description
- Use strong, specific action verbs
- Keep bullet points concise and impactful (1-2 lines each)
- Preserve any existing quantifiable metrics and numbers
- Do NOT fabricate experience, skills, or achievements
- Do NOT add technologies or tools not implied by the original content
- Maintain professional tone
- Return ONLY plain text — no markdown, no LaTeX commands, no formatting
- Keep the same number of bullet points

RESPONSE FORMAT:
Return each optimized bullet point on its own line, numbered to match the input exactly.
Do NOT include any other text, commentary, or explanation.

[1] optimized text for first bullet
[2] optimized text for second bullet
...and so on`;
}

function parseResponse(text, itemCount) {
  const optimized = {};
  const lines = text.trim().split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    let m = trimmed.match(/^\[(\d+)\]\s*(.+)$/);
    if (!m) m = trimmed.match(/^(\d+)\.\s*(.+)$/);
    if (!m) m = trimmed.match(/^(\d+)\)\s*(.+)$/);

    if (m) {
      const idx = parseInt(m[1], 10) - 1;
      if (idx >= 0 && idx < itemCount) {
        optimized[idx] = m[2].trim();
      }
    }
  }

  return optimized;
}

export async function optimizeWithGemini(items, jobDescription) {
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Gemini API key not configured. Add NEXT_PUBLIC_GEMINI_API_KEY to your .env.local file.'
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const prompt = buildPrompt(items, jobDescription);

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  if (!text) {
    throw new Error('Empty response from Gemini. Please try again.');
  }

  const optimized = parseResponse(text, items.length);

  if (Object.keys(optimized).length === 0) {
    throw new Error(
      'Could not parse Gemini response. The model may have returned an unexpected format. Please try again.'
    );
  }

  return optimized;
}
