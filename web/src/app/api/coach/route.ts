import { type CoachReply, coachRequest } from "@/features/coach/messages";
import {
  askModel,
  CoachError,
  coachSettings,
  EMPTY_REPLY,
} from "@/features/coach/openrouter";
import { coachMessages, readReply } from "@/features/coach/prompt";
import { loadUnit } from "@/features/lab/load";

// Settings are read when the app runs, not when it's built.
export const dynamic = "force-dynamic";

const answer = (body: CoachReply, status = 200) =>
  Response.json(body, { status });

/** Lets the page say whether Chip can reply. Never says anything about the key. */
export function GET() {
  return Response.json({ connected: coachSettings() !== null });
}

export async function POST(request: Request) {
  // Another website open in the same browser mustn't spend your credits.
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return answer({ problem: "Ask Chip from the Stackyard page." }, 403);
  }
  const settings = coachSettings();
  if (!settings) return answer({ problem: "Chip isn't connected." }, 503);

  const parsed = coachRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return answer({ problem: "That answer or its SQL is too long." }, 400);
  }
  const content = await loadUnit(parsed.data.unit);
  const question =
    content?.task.reflection.questions[parsed.data.answers.length];
  if (!content || !question) {
    return answer({ problem: "That question doesn't exist." }, 404);
  }

  try {
    const messages = coachMessages(content.task, parsed.data);
    const result = readReply(await askModel(settings, messages));
    if (!result.reply) throw new CoachError(EMPTY_REPLY);
    return answer(result);
  } catch (error) {
    if (!(error instanceof CoachError)) throw error;
    return answer({ problem: error.message }, 502);
  }
}
