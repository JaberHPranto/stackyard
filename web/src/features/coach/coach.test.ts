import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { GET, POST } from "@/app/api/coach/route";
import { taskSchema } from "@/features/lab/schema";
import { coachMessages, readReply } from "./prompt";

const LABS = path.join(import.meta.dirname, "../../../../labs");
const KEY = "sk-or-test-key";
const draft = { schema: "CREATE TABLE enrolment ();", operations: "" };
const question = {
  unit: "04-constraints",
  solved: true,
  draft,
  answers: [],
  asides: [],
  text: "It stops a race.",
};

const ask = (body: unknown, site = "same-origin") =>
  POST(
    new Request("http://127.0.0.1/api/coach", {
      method: "POST",
      headers: { "sec-fetch-site": site },
      body: JSON.stringify(body),
    }),
  );

const openRouter = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("LABS_DIR", LABS);
  vi.stubEnv("OPENROUTER_API_KEY", KEY);
  vi.stubEnv("OPENROUTER_MODEL", "some/model");
  vi.stubGlobal("fetch", openRouter);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  openRouter.mockReset();
});

it("returns the model's reply and never the key", async () => {
  openRouter.mockResolvedValue(
    Response.json({
      choices: [{ message: { content: "ANSWER\n Good point. " } }],
    }),
  );
  const response = await ask(question);
  const text = await response.text();
  expect(JSON.parse(text)).toEqual({ reply: "Good point.", answered: true });
  expect(text).not.toContain(KEY);

  const [url, sent] = openRouter.mock.calls[0] ?? [];
  expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
  expect(new Headers(sent?.headers).get("Authorization")).toBe(`Bearer ${KEY}`);
  expect(sent?.body).toContain("It stops a race.");
});

it.each([
  [401, "OPENROUTER_API_KEY"],
  [402, "credits"],
  [404, "OPENROUTER_MODEL"],
  [429, "Wait a minute"],
  [503, "in a moment"],
])("explains a %i from OpenRouter", async (code, words) => {
  openRouter.mockResolvedValue(
    Response.json({ error: { code, message: "no" } }, { status: code }),
  );
  const response = await ask(question);
  expect(response.status).toBe(502);
  expect((await response.json()).problem).toContain(words);
});

it("notices an error or an empty reply inside a successful response", async () => {
  openRouter.mockResolvedValueOnce(Response.json({ error: { code: 429 } }));
  openRouter.mockResolvedValueOnce(
    Response.json({ choices: [{ message: { content: null } }] }),
  );
  const first = await ask(question);
  expect((await first.json()).problem).toContain("Wait a minute");
  const second = await ask(question);
  expect((await second.json()).problem).toContain("empty reply");
});

it("spends nothing on requests it shouldn't answer", async () => {
  const status = async (change: object, site?: string) =>
    (await ask({ ...question, ...change }, site)).status;
  expect(await status({}, "cross-site")).toBe(403);
  expect(await status({ text: "" })).toBe(400);
  expect(await status({ text: "x".repeat(4_001) })).toBe(400);
  expect(await status({ unit: "../.." })).toBe(404);
  expect(await status({ answers: ["1", "2"] })).toBe(404);
  vi.stubEnv("OPENROUTER_API_KEY", "");
  expect(await status({})).toBe(503);
  expect(await GET().json()).toEqual({ connected: false });
  expect(openRouter).not.toHaveBeenCalled();
});

it.each([
  ["HELP\nThink of a shop.", "Think of a shop.", false],
  ["**HELP**\n\nThink of a shop.", "Think of a shop.", false],
  ["ANSWER: You're right.", "You're right.", true],
  ["Helpful start. You're right.", "Helpful start. You're right.", true],
])("reads %j", (content, reply, answered) => {
  expect(readReply(content)).toEqual({ reply, answered });
});

it("tells the model which question this is about, and what was said", () => {
  const file = path.join(
    LABS,
    "course-platform/units/04-constraints/task.yaml",
  );
  const task = taskSchema.parse(parse(readFileSync(file, "utf8")));
  const [, message] = coachMessages(task, {
    ...question,
    answers: ["first"],
    asides: [{ text: "what?", reply: "Think of a shop." }],
    text: "second",
  });
  const sent = message?.content ?? "";
  expect(sent).toContain(`Q: ${task.reflection.questions[0]}\nA: first`);
  expect(sent).toContain(`<question>\n${task.reflection.questions[1]}`);
  expect(sent).toContain("Learner: what?\nYou: Think of a shop.");
  expect(sent).toContain("<learner_wrote>\nsecond");
  expect(sent).toContain(draft.schema);
});
