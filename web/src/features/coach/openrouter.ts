import "server-only";
import { z } from "zod";

const URL = "https://openrouter.ai/api/v1/chat/completions";
const TIME_LIMIT_MS = 60_000;

/** The message is written for the learner. */
export class CoachError extends Error {}

/** Null when Chip isn't connected. Read on each call, so a restart is enough. */
export function coachSettings() {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.OPENROUTER_MODEL?.trim();
  return key && model ? { key, model } : null;
}

export const EMPTY_REPLY =
  "The model sent an empty reply. Ask again, or try another one.";

// A provider can fail after OpenRouter has already answered with status 200.
const completion = z.object({
  error: z.object({ code: z.union([z.number(), z.string()]) }).optional(),
  choices: z
    .array(z.object({ message: z.object({ content: z.string().nullish() }) }))
    .optional(),
});

function problemFor(status: number, model: string) {
  switch (status) {
    case 401:
      return "OpenRouter didn't accept the API key. Check OPENROUTER_API_KEY in web/.env.local, then restart the app.";
    case 402:
      return "Your OpenRouter account is out of credits.";
    case 400:
    case 404:
      return `OpenRouter couldn't use the model "${model}". Check OPENROUTER_MODEL in web/.env.local, then restart the app.`;
    case 429:
      return "OpenRouter is limiting requests. Wait a minute, then ask again.";
    default:
      return "OpenRouter had a problem. Ask again in a moment.";
  }
}

export async function askModel(
  { key, model }: { key: string; model: string },
  messages: Array<{ role: string; content: string }>,
) {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Title": "Stackyard",
      },
      body: JSON.stringify({
        model,
        messages,
        // Room for models that think first. The reply itself is short.
        max_completion_tokens: 3_000,
        reasoning: { effort: "low" },
      }),
      signal: AbortSignal.timeout(TIME_LIMIT_MS),
    });
    body = await response.json().catch(() => null);
  } catch (error) {
    const slow = error instanceof Error && error.name === "TimeoutError";
    throw new CoachError(
      slow
        ? "The model took longer than a minute. Ask again, or choose a faster one."
        : "Couldn't reach OpenRouter. Check your internet connection.",
    );
  }
  const parsed = completion.safeParse(body);
  const failure = parsed.data?.error;
  if (!response.ok || failure) {
    const status = response.ok ? Number(failure?.code) : response.status;
    // The key is only in the request, so this is safe to log.
    console.error(`OpenRouter answered ${status}`, body);
    throw new CoachError(problemFor(status, model));
  }
  const reply = parsed.data?.choices?.[0]?.message.content?.trim();
  if (!reply) {
    throw new CoachError(EMPTY_REPLY);
  }
  return reply;
}
