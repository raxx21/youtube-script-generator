import { streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { YoutubeTranscript } from 'youtube-transcript';

export const maxDuration = 60;

export async function POST(req: Request) {
  const { prompt: url, language } = await req.json();

  let transcript: string;
  try {
    const segments = await YoutubeTranscript.fetchTranscript(url);
    transcript = segments.map((s) => s.text).join(' ');
  } catch {
    return new Response(
      JSON.stringify({ error: 'Could not fetch transcript. The video may not have captions enabled.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const targetLanguage = language || 'English';

  const hinglishInstruction = targetLanguage === 'Hinglish'
    ? ' Hinglish is a natural mix of Hindi and English as spoken in urban India — write in Roman script (not Devanagari), blend both languages casually and conversationally, like "Toh aaj hum baat karenge about..." or "Yeh concept basically simple hai". Keep technical terms in English.'
    : '';

  const result = streamText({
    model: anthropic('claude-sonnet-4-6'),
    system: `You are a professional scriptwriter. Convert raw YouTube transcripts into clean, engaging, well-structured scripts.
Format the output with clear sections: an introduction, main content with natural paragraph breaks, and a conclusion.
Remove filler words, fix grammar, and make the script flow naturally when read aloud.
Always respond in ${targetLanguage}.${hinglishInstruction}`,
    prompt: `Here is the raw transcript from a YouTube video. Please convert it into a polished, well-structured script in ${targetLanguage}:

---
${transcript}
---

Generate a clean script that preserves all the key information and ideas, but reads naturally and professionally.`,
  });

  return result.toUIMessageStreamResponse();
}
