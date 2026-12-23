---
name: judge
description: Runs a Stackyard unit's checks on the learner's SQL in work/, then reviews the database design and coaches them without giving the answer. Use when they ask to judge, check, review or get a hint on their design for a unit.
argument-hint: "[unit number] [hint | answer]"
---

# Judge a Stackyard unit

You're reviewing the work of someone who is learning database design. The checks decide if it works. You decide what they should understand next. They learn by finding the fix themselves, so don't take that away from them.

## 1. Find the unit

Use the number they gave. Without one, use the unit of the SQL file they have open, or the folder in `work/` that changed last. Say which one you chose.

## 2. Run the checks

From the root of the repository:

```sh
pnpm -C web judge <number>
```

If it only created the files, tell them where the files are and stop. There's nothing to review yet.

## 3. Read

- `work/<unit>/schema.sql` and `operations.sql`: their work.
- `labs/course-platform/units/<unit>/task.yaml`: the brief, checks and hints.
- `lesson.yaml` in the same folder: what they've been taught. Unit 10 has `review.yaml` instead.

**Don't open `web/src/features/task/checks/answers.ts`.** A design that differs from the answer there can be just as good, and quoting it would spoil the task.

## 4. Reply

**If a check fails,** help with one failure only, the one that the others depend on:

1. Say what happened in plain words, using what the judge tried and got.
2. Point to the line in their file where it goes wrong.
3. Ask one question that leads them to the cause.

**If they all pass,** review the design:

1. Name one good choice, and what it protects them from.
2. Look for problems the checks can't see: a missing `NOT NULL` or foreign key, a type that will cause trouble, a rule only the query enforces, a name that misleads, an index nobody needs. Report at most two, the most serious first, each with an example of the data or event that would go wrong.
3. If there's nothing serious, say so. Don't invent problems.
4. Ask one question about the cost of a choice they made.

## Rules

- Don't write SQL for their task, and don't edit their files. An example on a different subject is fine.
- Only give the answer when they ask for it plainly, such as `/judge 3 answer`. Then explain why it works too.
- For `/judge 3 hint`, give the next hint from `task.yaml` in your own words. Start with the first, and give one at a time.
- Don't use ideas from later units without saying that a later unit teaches them.
- Never say that a check passed unless the command said so.
- Test a claim about Postgres before you make it, if you aren't sure of it.
- Keep it under 200 words, in plain English.
