/**
 * SPOILERS. Full answers to every task, used only by the tests.
 *
 * Each unit has answers that must pass, including designs that differ from the
 * lesson's, and changes to the first answer that must fail one named check.
 */

type Answer = { schema: string; operations: string };

/** [what is wrong, the check that must catch it, text to find, replacement] */
type Mistake = [string, string, string, string];

export type UnitAnswers = {
  right: Record<string, Answer>;
  wrong: Mistake[];
};

const ID = "bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY";
const STUDENT = `CREATE TABLE student (id ${ID}, name text NOT NULL);`;
const COURSE = `CREATE TABLE course (id ${ID}, title text NOT NULL);`;
const ADD_STUDENT = `-- add_student
INSERT INTO student (name) VALUES (:name);`;
const ADD_COURSE = `-- add_course
INSERT INTO course (title) VALUES (:title);`;

const entities: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `
CREATE TABLE student (
  id ${ID},
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  joined_on date NOT NULL
);
CREATE TABLE instructor (id ${ID}, name text NOT NULL, bio text);
CREATE TABLE course (id ${ID}, title text NOT NULL, price numeric(8, 2) NOT NULL);`,
      operations: `
-- add_student
INSERT INTO student (name, email, joined_on) VALUES (:name, :email, :joined_on);
-- find_student
SELECT id, name, joined_on FROM student WHERE email = :email;
-- change_student_email
UPDATE student SET email = :email WHERE id = :student_id;
-- add_instructor
INSERT INTO instructor (name, bio) VALUES (:name, :bio);
-- add_course
INSERT INTO course (title, price) VALUES (:title, :price);
-- list_courses
SELECT id, title, price FROM course;`,
    },
    "uuids, other names and a timestamp": {
      schema: `
CREATE TABLE learners (
  learner_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(200) NOT NULL,
  email varchar(200) NOT NULL,
  joined timestamptz NOT NULL
);
CREATE TABLE teachers (id serial PRIMARY KEY, name text NOT NULL, bio text NOT NULL DEFAULT '');
CREATE TABLE courses (id serial PRIMARY KEY, title text NOT NULL, cents integer NOT NULL);`,
      operations: `
-- add_student
INSERT INTO learners (full_name, email, joined) VALUES (:name, :email, :joined_on);
-- find_student
SELECT learner_id AS id, full_name AS name, joined AS joined_on FROM learners WHERE email = :email;
-- change_student_email
UPDATE learners SET email = :email WHERE learner_id = :student_id;
-- add_instructor
INSERT INTO teachers (name, bio) VALUES (:name, coalesce(:bio, ''));
-- add_course
INSERT INTO courses (title, cents) VALUES (:title, :price::numeric * 100);
-- list_courses
SELECT id, title, (cents / 100.0)::numeric(8, 2) AS price FROM courses;`,
    },
  },
  wrong: [
    [
      "changes every namesake",
      "same-name",
      "WHERE id = :student_id",
      "WHERE name = (SELECT name FROM student WHERE id = :student_id)",
    ],
    ["requires a bio", "no-bio", "bio text", "bio text NOT NULL"],
    ["name is optional", "no-name", "name text NOT NULL,\n", "name text,\n"],
    ["rounds money", "exact-price", "numeric(8, 2)", "integer"],
    ["money as real", "exact-price", "numeric(8, 2)", "numeric(8, 1)"],
    ["forgets a column", "find-student", "id, name, joined_on", "id, name"],
  ],
};

const oneToMany: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${COURSE}
CREATE TABLE module (
  id ${ID},
  course_id bigint NOT NULL REFERENCES course (id) ON DELETE CASCADE,
  title text NOT NULL,
  position int NOT NULL,
  UNIQUE (course_id, position)
);
CREATE TABLE lesson (
  id ${ID},
  module_id bigint NOT NULL REFERENCES module (id) ON DELETE CASCADE,
  title text NOT NULL,
  position int NOT NULL,
  UNIQUE (module_id, position)
);`,
      operations: `${ADD_COURSE}
-- list_courses
SELECT id, title FROM course ORDER BY id;
-- add_module
INSERT INTO module (course_id, title, position) VALUES (:course_id, :title, :position);
-- list_modules
SELECT id, title FROM module WHERE course_id = :course_id ORDER BY position;
-- add_lesson
INSERT INTO lesson (module_id, title, position) VALUES (:module_id, :title, :position);
-- list_lessons
SELECT id, title FROM lesson WHERE module_id = :module_id ORDER BY position;
-- delete_course
DELETE FROM course WHERE id = :course_id;`,
    },
    "deletes in three statements, with deferred rules": {
      schema: `${COURSE}
CREATE TABLE section (
  id ${ID},
  course_id bigint NOT NULL REFERENCES course (id),
  title text NOT NULL,
  spot int NOT NULL,
  UNIQUE (course_id, spot) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE lecture (
  id ${ID},
  section_id bigint NOT NULL REFERENCES section (id),
  title text NOT NULL,
  spot int NOT NULL,
  UNIQUE (section_id, spot) DEFERRABLE INITIALLY DEFERRED
);`,
      operations: `${ADD_COURSE}
-- list_courses
SELECT id, title FROM course ORDER BY id;
-- add_module
INSERT INTO section (course_id, title, spot) VALUES (:course_id, :title, :position);
-- list_modules
SELECT id, title FROM section WHERE course_id = :course_id ORDER BY spot;
-- add_lesson
INSERT INTO lecture (section_id, title, spot) VALUES (:module_id, :title, :position);
-- list_lessons
SELECT id, title FROM lecture WHERE section_id = :module_id ORDER BY spot;
-- delete_course
DELETE FROM lecture WHERE section_id IN (SELECT id FROM section WHERE course_id = :course_id);
DELETE FROM section WHERE course_id = :course_id;
DELETE FROM course WHERE id = :course_id;`,
    },
  },
  wrong: [
    [
      "lists lessons as added",
      "lesson-order",
      "module_id = :module_id ORDER BY position",
      "module_id = :module_id ORDER BY id",
    ],
    [
      "positions shared by every course",
      "own-positions",
      "UNIQUE (course_id, position)",
      "UNIQUE (position)",
    ],
    [
      "two lessons in one spot",
      "taken-spot",
      ",\n  UNIQUE (module_id, position)",
      "",
    ],
    [
      "no foreign key on lesson",
      "unknown-module",
      "REFERENCES module (id) ON DELETE CASCADE",
      "",
    ],
    [
      "delete is blocked",
      "delete-all",
      "REFERENCES course (id) ON DELETE CASCADE",
      "REFERENCES course (id)",
    ],
    [
      "deletes every course",
      "delete-all",
      "DELETE FROM course WHERE id = :course_id",
      "DELETE FROM course",
    ],
  ],
};

const manyToMany: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${COURSE}
CREATE TABLE instructor (id ${ID}, name text NOT NULL);
CREATE TABLE course_instructor (
  course_id bigint NOT NULL REFERENCES course (id) ON DELETE CASCADE,
  instructor_id bigint NOT NULL REFERENCES instructor (id) ON DELETE RESTRICT,
  position smallint NOT NULL,
  PRIMARY KEY (course_id, instructor_id)
);
CREATE INDEX ON course_instructor (instructor_id);`,
      operations: `
-- add_instructor
INSERT INTO course_instructor VALUES (:course_id, :instructor_id, :position);
-- list_course_instructors
SELECT i.name FROM course_instructor ci JOIN instructor i ON i.id = ci.instructor_id
WHERE ci.course_id = :course_id ORDER BY ci.position;
-- list_instructor_courses
SELECT c.title FROM course_instructor ci JOIN course c ON c.id = ci.course_id
WHERE ci.instructor_id = :instructor_id;`,
    },
    "own id, and the instructor first in the unique key": {
      schema: `${COURSE}
CREATE TABLE instructor (id ${ID}, name text NOT NULL);
CREATE TABLE teaching (
  id ${ID},
  teacher bigint NOT NULL REFERENCES instructor,
  course bigint NOT NULL REFERENCES course ON DELETE CASCADE,
  place int NOT NULL,
  UNIQUE (teacher, course)
);`,
      operations: `
-- add_instructor
INSERT INTO teaching (course, teacher, place) VALUES (:course_id, :instructor_id, :position);
-- list_course_instructors
SELECT i.id, i.name FROM teaching t JOIN instructor i ON i.id = t.teacher
WHERE t.course = :course_id ORDER BY t.place;
-- list_instructor_courses
SELECT c.id, c.title FROM teaching t JOIN course c ON c.id = t.course
WHERE t.teacher = :instructor_id;`,
    },
  },
  wrong: [
    ["no order", "chosen-order", " ORDER BY ci.position", ""],
    [
      "allows duplicates",
      "no-duplicates",
      ",\n  PRIMARY KEY (course_id, instructor_id)",
      "",
    ],
    [
      "no link to instructor",
      "unknown-instructor",
      "REFERENCES instructor (id) ON DELETE RESTRICT",
      "",
    ],
    [
      "links outlive the course",
      "no-orphans",
      "REFERENCES course (id) ON DELETE CASCADE",
      "",
    ],
    [
      "course can't be deleted",
      "no-orphans",
      "REFERENCES course (id) ON DELETE CASCADE",
      "REFERENCES course (id)",
    ],
    [
      "no index",
      "uses-index",
      "CREATE INDEX ON course_instructor (instructor_id);",
      "",
    ],
  ],
};

const constraints: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${STUDENT}${COURSE}
CREATE TABLE enrolment (
  id ${ID},
  student_id bigint NOT NULL REFERENCES student (id),
  course_id bigint NOT NULL REFERENCES course (id),
  goal_weeks smallint NOT NULL CHECK (goal_weeks BETWEEN 1 AND 52),
  left_at timestamptz
);
CREATE UNIQUE INDEX ON enrolment (student_id, course_id) WHERE left_at IS NULL;`,
      operations: `${ADD_STUDENT}
${ADD_COURSE}
-- enrol
INSERT INTO enrolment (student_id, course_id, goal_weeks) VALUES (:student_id, :course_id, :goal_weeks);
-- leave_course
UPDATE enrolment SET left_at = now()
WHERE student_id = :student_id AND course_id = :course_id AND left_at IS NULL;
-- list_active_courses
SELECT course_id, goal_weeks FROM enrolment WHERE student_id = :student_id AND left_at IS NULL;
-- enrolment_history
SELECT id, goal_weeks FROM enrolment
WHERE student_id = :student_id AND course_id = :course_id ORDER BY id;`,
    },
    "a true or NULL column": {
      schema: `${STUDENT}${COURSE}
CREATE TABLE enrolment (
  id ${ID},
  student_id bigint NOT NULL REFERENCES student (id),
  course_id bigint NOT NULL REFERENCES course (id),
  goal_weeks int NOT NULL CHECK (goal_weeks >= 1 AND goal_weeks <= 52),
  active boolean DEFAULT true CHECK (active),
  UNIQUE (student_id, course_id, active)
);`,
      operations: `${ADD_STUDENT}
${ADD_COURSE}
-- enrol
INSERT INTO enrolment (student_id, course_id, goal_weeks) VALUES (:student_id, :course_id, :goal_weeks);
-- leave_course
UPDATE enrolment SET active = NULL WHERE student_id = :student_id AND course_id = :course_id AND active;
-- list_active_courses
SELECT course_id, goal_weeks FROM enrolment WHERE student_id = :student_id AND active;
-- enrolment_history
SELECT id, goal_weeks FROM enrolment
WHERE student_id = :student_id AND course_id = :course_id ORDER BY id;`,
    },
  },
  wrong: [
    ["nothing is unique", "no-double", "CREATE UNIQUE INDEX", "CREATE INDEX"],
    [
      "unique for ever",
      "come-back",
      "(student_id, course_id) WHERE left_at IS NULL",
      "(student_id, course_id)",
    ],
    [
      "leaving deletes the row",
      "history",
      "UPDATE enrolment SET left_at = now()",
      "DELETE FROM enrolment",
    ],
    [
      "leaves every course",
      "other-course",
      "WHERE student_id = :student_id AND course_id = :course_id AND left_at IS NULL;",
      "WHERE student_id = :student_id AND left_at IS NULL;",
    ],
    [
      "takes everyone out",
      "other-course",
      "WHERE student_id = :student_id AND course_id = :course_id AND left_at IS NULL;",
      "WHERE course_id = :course_id AND left_at IS NULL;",
    ],
    [
      "any goal is allowed",
      "goal-range",
      " CHECK (goal_weeks BETWEEN 1 AND 52)",
      "",
    ],
    ["52 is refused", "goal-range", "BETWEEN 1 AND 52", "BETWEEN 1 AND 51"],
  ],
};

const historicalValues: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${STUDENT}
CREATE TABLE course (id ${ID}, title text NOT NULL, price numeric(8, 2) NOT NULL CHECK (price >= 0));
CREATE TABLE enrolment (
  student_id bigint NOT NULL REFERENCES student (id),
  course_id bigint NOT NULL REFERENCES course (id) ON DELETE RESTRICT,
  price_paid numeric(8, 2) NOT NULL CHECK (price_paid >= 0),
  PRIMARY KEY (student_id, course_id)
);`,
      operations: `${ADD_STUDENT}
-- add_course
INSERT INTO course (title, price) VALUES (:title, :price);
-- change_price
UPDATE course SET price = :price WHERE id = :course_id;
-- enrol
INSERT INTO enrolment (student_id, course_id, price_paid)
SELECT :student_id, id, price FROM course WHERE id = :course_id;
-- receipt
SELECT c.title, e.price_paid FROM enrolment e JOIN course c ON c.id = e.course_id
WHERE e.student_id = :student_id;
-- delete_course
DELETE FROM course WHERE id = :course_id;`,
    },
    "a table of prices over time": {
      schema: `${STUDENT}
CREATE TABLE course (id ${ID}, title text NOT NULL);
CREATE TABLE course_price (
  id ${ID},
  course_id bigint NOT NULL REFERENCES course (id) ON DELETE CASCADE,
  price numeric(8, 2) NOT NULL CHECK (price >= 0)
);
CREATE TABLE enrolment (
  student_id bigint NOT NULL REFERENCES student (id),
  course_id bigint NOT NULL REFERENCES course (id),
  course_price_id bigint NOT NULL REFERENCES course_price (id),
  PRIMARY KEY (student_id, course_id)
);`,
      operations: `${ADD_STUDENT}
-- add_course
WITH new AS (INSERT INTO course (title) VALUES (:title) RETURNING id)
INSERT INTO course_price (course_id, price) SELECT id, :price::numeric FROM new;
-- change_price
INSERT INTO course_price (course_id, price) VALUES (:course_id, :price);
-- enrol
INSERT INTO enrolment SELECT :student_id::bigint, course_id, id FROM course_price
WHERE course_id = :course_id ORDER BY id DESC LIMIT 1;
-- receipt
SELECT c.title, p.price AS price_paid FROM enrolment e
JOIN course c ON c.id = e.course_id JOIN course_price p ON p.id = e.course_price_id
WHERE e.student_id = :student_id;
-- delete_course
DELETE FROM course WHERE id = :course_id;`,
    },
  },
  wrong: [
    [
      "receipt shows today's price",
      "price-kept",
      "e.price_paid FROM",
      "c.price AS price_paid FROM",
    ],
    [
      "price written by hand",
      "new-price",
      "SELECT :student_id, id, price FROM",
      "SELECT :student_id, id, 40 FROM",
    ],
    [
      "free courses are refused",
      "free",
      "CHECK (price_paid >= 0)",
      "CHECK (price_paid > 0)",
    ],
    ["negative prices", "no-negative", " CHECK (price >= 0)", ""],
    ["delete takes receipts", "keep-sold", "RESTRICT", "CASCADE"],
    [
      "never deletes",
      "keep-sold",
      "DELETE FROM course WHERE id = :course_id",
      "DELETE FROM course WHERE id = :course_id AND false",
    ],
  ],
};

const upserts: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${STUDENT}
CREATE TABLE lesson (id ${ID}, title text NOT NULL);
CREATE TABLE progress (
  student_id bigint NOT NULL REFERENCES student (id),
  lesson_id bigint NOT NULL REFERENCES lesson (id),
  seconds int NOT NULL DEFAULT 0 CHECK (seconds >= 0),
  completed boolean NOT NULL DEFAULT false,
  PRIMARY KEY (student_id, lesson_id)
);`,
      operations: `${ADD_STUDENT}
-- add_lesson
INSERT INTO lesson (title) VALUES (:title);
-- save_progress
INSERT INTO progress (student_id, lesson_id, seconds) VALUES (:student_id, :lesson_id, :seconds)
ON CONFLICT (student_id, lesson_id) DO UPDATE SET seconds = EXCLUDED.seconds;
-- complete_lesson
INSERT INTO progress (student_id, lesson_id, completed) VALUES (:student_id, :lesson_id, true)
ON CONFLICT (student_id, lesson_id) DO UPDATE SET completed = true;
-- get_progress
SELECT seconds, completed FROM progress WHERE student_id = :student_id AND lesson_id = :lesson_id;`,
    },
    "a completion time, in its own column": {
      schema: `${STUDENT}
CREATE TABLE lesson (id ${ID}, title text NOT NULL);
CREATE TABLE watch (
  id ${ID},
  student_id bigint REFERENCES student (id),
  lesson_id bigint REFERENCES lesson (id),
  seconds int,
  completed_at timestamptz,
  UNIQUE (student_id, lesson_id)
);`,
      operations: `${ADD_STUDENT}
-- add_lesson
INSERT INTO lesson (title) VALUES (:title);
-- save_progress
INSERT INTO watch (student_id, lesson_id, seconds) VALUES (:student_id, :lesson_id, :seconds)
ON CONFLICT (student_id, lesson_id) DO UPDATE SET seconds = :seconds;
-- complete_lesson
INSERT INTO watch (student_id, lesson_id, completed_at) VALUES (:student_id, :lesson_id, now())
ON CONFLICT (student_id, lesson_id) DO UPDATE SET completed_at = coalesce(watch.completed_at, now());
-- get_progress
SELECT coalesce(seconds, 0) AS seconds, completed_at IS NOT NULL AS completed
FROM watch WHERE student_id = :student_id AND lesson_id = :lesson_id;`,
    },
  },
  wrong: [
    [
      "save only updates",
      "first-save",
      "INSERT INTO progress (student_id, lesson_id, seconds) VALUES (:student_id, :lesson_id, :seconds)\nON CONFLICT (student_id, lesson_id) DO UPDATE SET seconds = EXCLUDED.seconds;",
      "UPDATE progress SET seconds = :seconds WHERE student_id = :student_id AND lesson_id = :lesson_id;",
    ],
    [
      "ignores later saves",
      "one-row",
      "DO UPDATE SET seconds = EXCLUDED.seconds",
      "DO NOTHING",
    ],
    [
      "watching again resets it",
      "rewatch",
      "SET seconds = EXCLUDED.seconds",
      "SET seconds = EXCLUDED.seconds, completed = false",
    ],
    [
      "complete only updates",
      "skip-ahead",
      "INSERT INTO progress (student_id, lesson_id, completed) VALUES (:student_id, :lesson_id, true)\nON CONFLICT (student_id, lesson_id) DO UPDATE SET completed = true;",
      "UPDATE progress SET completed = true WHERE student_id = :student_id AND lesson_id = :lesson_id;",
    ],
    [
      "completing loses the place",
      "keeps-place",
      "SET completed = true",
      "SET completed = true, seconds = EXCLUDED.seconds",
    ],
  ],
};

const joins: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${STUDENT}${COURSE}
CREATE TABLE lesson (id ${ID}, course_id bigint NOT NULL REFERENCES course (id), title text NOT NULL);
CREATE TABLE enrolment (
  student_id bigint NOT NULL REFERENCES student (id),
  course_id bigint NOT NULL REFERENCES course (id),
  PRIMARY KEY (student_id, course_id)
);
CREATE TABLE completed_lesson (
  student_id bigint NOT NULL REFERENCES student (id),
  lesson_id bigint NOT NULL REFERENCES lesson (id),
  PRIMARY KEY (student_id, lesson_id)
);`,
      operations: `${ADD_STUDENT}
${ADD_COURSE}
-- add_lesson
INSERT INTO lesson (course_id, title) VALUES (:course_id, :title);
-- enrol
INSERT INTO enrolment (student_id, course_id) VALUES (:student_id, :course_id);
-- complete_lesson
INSERT INTO completed_lesson (student_id, lesson_id) VALUES (:student_id, :lesson_id);
-- my_courses
SELECT c.title, count(l.id) AS lessons, count(d.lesson_id) AS completed,
  coalesce(100 * count(d.lesson_id) / nullif(count(l.id), 0), 0) AS percent
FROM enrolment e
JOIN course c ON c.id = e.course_id
LEFT JOIN lesson l ON l.course_id = c.id
LEFT JOIN completed_lesson d ON d.lesson_id = l.id AND d.student_id = e.student_id
WHERE e.student_id = :student_id
GROUP BY c.id, c.title;
-- course_popularity
SELECT c.title, count(e.student_id) AS students
FROM course c LEFT JOIN enrolment e ON e.course_id = c.id
GROUP BY c.id, c.title ORDER BY students DESC;`,
    },
  },
  wrong: [
    [
      "divides first",
      "percent",
      "100 * count(d.lesson_id) / nullif(count(l.id), 0)",
      "count(d.lesson_id) / nullif(count(l.id), 0) * 100",
    ],
    [
      "hides unstarted courses",
      "not-started",
      "LEFT JOIN completed_lesson",
      "JOIN completed_lesson",
    ],
    [
      "counts everyone's lessons",
      "only-mine",
      " AND d.student_id = e.student_id",
      "",
    ],
    ["divides by zero", "no-lessons", "nullif(count(l.id), 0)", "count(l.id)"],
    [
      "counts the empty row",
      "empty-course",
      "count(e.student_id) AS students",
      "count(*) AS students",
    ],
    [
      "hides empty courses",
      "empty-course",
      "FROM course c LEFT JOIN enrolment",
      "FROM course c JOIN enrolment",
    ],
    ["not sorted", "empty-course", " ORDER BY students DESC", " ORDER BY c.id"],
  ],
};

const indexes: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `
CREATE TABLE student (id ${ID}, name text NOT NULL, email text NOT NULL UNIQUE);
CREATE TABLE lesson (id ${ID}, title text NOT NULL);
CREATE TABLE lesson_progress (
  student_id bigint NOT NULL REFERENCES student (id),
  lesson_id bigint NOT NULL REFERENCES lesson (id),
  seconds integer NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (lesson_id, student_id)
);
CREATE INDEX ON lesson_progress (student_id, updated_at);
CREATE INDEX ON student (lower(email));`,
      operations: `
-- recent_lessons
SELECT l.title, p.updated_at FROM lesson_progress p JOIN lesson l ON l.id = p.lesson_id
WHERE p.student_id = :student_id ORDER BY p.updated_at DESC LIMIT 10;
-- find_student
SELECT id, name FROM student WHERE lower(email) = lower(:email);`,
    },
    "a unique lowercase email, and everything in the index": {
      schema: `
CREATE TABLE student (id ${ID}, name text NOT NULL, email text NOT NULL);
CREATE UNIQUE INDEX ON student (lower(email)) INCLUDE (id, name);
CREATE TABLE lesson (id ${ID}, title text NOT NULL);
CREATE TABLE lesson_progress (
  student_id bigint NOT NULL REFERENCES student (id),
  lesson_id bigint NOT NULL REFERENCES lesson (id),
  seconds integer NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (student_id, lesson_id)
);
CREATE INDEX ON lesson_progress (student_id, updated_at DESC) INCLUDE (lesson_id);`,
      operations: `
-- recent_lessons
WITH latest AS (
  SELECT lesson_id, updated_at FROM lesson_progress
  WHERE student_id = :student_id ORDER BY updated_at DESC LIMIT 10
)
SELECT l.title, latest.updated_at FROM latest JOIN lesson l ON l.id = latest.lesson_id
ORDER BY latest.updated_at DESC;
-- find_student
SELECT id, name FROM student WHERE lower(email) = lower(:email);`,
    },
  },
  wrong: [
    [
      "no index for the student",
      "fast-lessons",
      "CREATE INDEX ON lesson_progress (student_id, updated_at);",
      "",
    ],
    [
      "indexes the student only",
      "fast-lessons",
      "(student_id, updated_at)",
      "(student_id)",
    ],
    [
      "puts the time first",
      "fast-lessons",
      "(student_id, updated_at)",
      "(updated_at, student_id)",
    ],
    [
      "indexes the email as typed",
      "fast-email",
      "student (lower(email))",
      "student (email)",
    ],
    [
      "breaks other cases to be fast",
      "any-case",
      "lower(email) = lower(:email)",
      "email = :email",
    ],
    ["oldest first", "right-lessons", "updated_at DESC", "updated_at"],
    [
      "an index for everything",
      "few-indexes",
      "CREATE INDEX ON student",
      "CREATE INDEX ON lesson_progress (seconds); CREATE INDEX ON student",
    ],
  ],
};

const writeLoad: UnitAnswers = {
  right: {
    "like the lesson": {
      schema: `${STUDENT}
CREATE TABLE lesson (id ${ID}, title text NOT NULL);
CREATE TABLE progress (
  student_id bigint NOT NULL REFERENCES student (id),
  lesson_id bigint NOT NULL REFERENCES lesson (id),
  seconds integer NOT NULL CHECK (seconds >= 0),
  sent_at timestamptz NOT NULL,
  PRIMARY KEY (student_id, lesson_id)
);`,
      operations: `
-- save_progress
INSERT INTO progress (student_id, lesson_id, seconds, sent_at)
VALUES (:student_id, :lesson_id, :seconds, :sent_at)
ON CONFLICT (student_id, lesson_id) DO UPDATE
SET seconds = EXCLUDED.seconds, sent_at = EXCLUDED.sent_at
WHERE progress.sent_at < EXCLUDED.sent_at;
-- get_progress
SELECT seconds FROM progress WHERE student_id = :student_id AND lesson_id = :lesson_id;
-- save_batch
INSERT INTO progress (student_id, lesson_id, seconds, sent_at)
SELECT DISTINCT ON (u.student_id, u.lesson_id) u.student_id, u.lesson_id, u.seconds, u.sent_at
FROM jsonb_to_recordset(:updates)
  AS u (student_id bigint, lesson_id bigint, seconds integer, sent_at timestamptz)
JOIN student s ON s.id = u.student_id
ORDER BY u.student_id, u.lesson_id, u.sent_at DESC
ON CONFLICT (student_id, lesson_id) DO UPDATE
SET seconds = EXCLUDED.seconds, sent_at = EXCLUDED.sent_at
WHERE progress.sent_at < EXCLUDED.sent_at;
-- end`,
    },
    "a window function and EXISTS": {
      schema: `${STUDENT}
CREATE TABLE lesson (id ${ID}, title text NOT NULL);
CREATE TABLE progress (
  student_id bigint NOT NULL REFERENCES student (id),
  lesson_id bigint NOT NULL REFERENCES lesson (id),
  seconds integer NOT NULL,
  sent_at timestamptz NOT NULL,
  PRIMARY KEY (student_id, lesson_id)
) WITH (fillfactor = 70);`,
      operations: `
-- save_progress
INSERT INTO progress VALUES (:student_id, :lesson_id, :seconds, :sent_at)
ON CONFLICT (student_id, lesson_id) DO UPDATE
SET seconds = EXCLUDED.seconds, sent_at = EXCLUDED.sent_at;
-- get_progress
SELECT seconds FROM progress WHERE student_id = :student_id AND lesson_id = :lesson_id;
-- save_batch
WITH ranked AS (
  SELECT u.*, row_number() OVER (PARTITION BY student_id, lesson_id ORDER BY sent_at DESC) AS place
  FROM json_to_recordset(:updates::json)
    AS u (student_id bigint, lesson_id bigint, seconds integer, sent_at timestamptz)
)
INSERT INTO progress SELECT student_id, lesson_id, seconds, sent_at FROM ranked
WHERE place = 1 AND EXISTS (SELECT 1 FROM student WHERE id = ranked.student_id)
ON CONFLICT (student_id, lesson_id) DO UPDATE
SET seconds = CASE WHEN EXCLUDED.sent_at > progress.sent_at THEN EXCLUDED.seconds ELSE progress.seconds END,
    sent_at = greatest(EXCLUDED.sent_at, progress.sent_at);`,
    },
  },
  wrong: [
    [
      "only saves the first",
      "saves-all",
      "ORDER BY u.student_id, u.lesson_id, u.sent_at DESC",
      "ORDER BY u.student_id, u.lesson_id, u.sent_at DESC LIMIT 1",
    ],
    [
      "doesn't remove duplicates",
      "same-lesson",
      "DISTINCT ON (u.student_id, u.lesson_id) ",
      "",
    ],
    ["keeps the oldest", "same-lesson", "u.sent_at DESC", "u.sent_at"],
    [
      "one row for each student",
      "same-lesson",
      "DISTINCT ON (u.student_id, u.lesson_id)",
      "DISTINCT ON (u.student_id)",
    ],
    [
      "late lists win",
      "late-list",
      "WHERE progress.sent_at < EXCLUDED.sent_at;\n-- end",
      "",
    ],
    [
      "one deleted student stops the list",
      "deleted-student",
      "JOIN student s ON s.id = u.student_id",
      "",
    ],
    [
      "saves strangers by dropping the rule",
      "deleted-student",
      "JOIN student s ON s.id = u.student_id",
      "LEFT JOIN student s ON s.id = u.student_id",
    ],
    [
      "keeps the old index",
      "cheap-saves",
      "  PRIMARY KEY (student_id, lesson_id)\n);",
      "  PRIMARY KEY (student_id, lesson_id)\n);\nCREATE INDEX ON progress (sent_at);",
    ],
  ],
};

const review: UnitAnswers = {
  right: {
    "a partial unique index": {
      schema: `
CREATE TABLE member (id ${ID}, name text NOT NULL, email text NOT NULL UNIQUE);
CREATE TABLE court (id ${ID}, name text NOT NULL, price numeric(8, 2) NOT NULL CHECK (price >= 0));
CREATE TABLE booking (
  id ${ID},
  member_id bigint NOT NULL REFERENCES member (id),
  court_id bigint NOT NULL REFERENCES court (id),
  starts_at timestamptz NOT NULL CHECK (extract(minute FROM starts_at) = 0 AND extract(second FROM starts_at) = 0),
  price_paid numeric(8, 2) NOT NULL,
  cancelled_at timestamptz
);
CREATE UNIQUE INDEX ON booking (court_id, starts_at) WHERE cancelled_at IS NULL;`,
      operations: `
-- add_member
INSERT INTO member (name, email) VALUES (:name, :email);
-- find_member
SELECT id, name FROM member WHERE email = :email;
-- add_court
INSERT INTO court (name, price) VALUES (:name, :price);
-- list_courts
SELECT id, name, price FROM court;
-- change_price
UPDATE court SET price = :price WHERE id = :court_id;
-- book
INSERT INTO booking (member_id, court_id, starts_at, price_paid)
SELECT :member_id, id, :starts_at, price FROM court WHERE id = :court_id;
-- cancel_booking
UPDATE booking SET cancelled_at = now() WHERE id = :booking_id AND cancelled_at IS NULL;
-- member_bookings
SELECT b.id, c.name AS court, b.starts_at, b.price_paid, b.cancelled_at IS NOT NULL AS cancelled
FROM booking b JOIN court c ON c.id = b.court_id
WHERE b.member_id = :member_id ORDER BY b.starts_at DESC;
-- court_report
SELECT c.name AS court, count(b.id) AS hours, coalesce(sum(b.price_paid), 0) AS earned
FROM court c LEFT JOIN booking b ON b.court_id = c.id AND b.cancelled_at IS NULL
GROUP BY c.id, c.name ORDER BY earned DESC;`,
    },
    "a day and an hour, with uuids": {
      schema: `
CREATE TABLE person (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text NOT NULL);
CREATE UNIQUE INDEX ON person (lower(email));
CREATE TABLE court (id serial PRIMARY KEY, name text NOT NULL UNIQUE, cents int NOT NULL);
CREATE TABLE reservation (
  id serial PRIMARY KEY,
  who uuid NOT NULL REFERENCES person,
  court int NOT NULL REFERENCES court,
  starts_at timestamp NOT NULL CHECK (date_trunc('hour', starts_at) = starts_at),
  cents int NOT NULL,
  active boolean DEFAULT true CHECK (active),
  UNIQUE (court, starts_at, active)
);`,
      operations: `
-- add_member
INSERT INTO person (name, email) VALUES (:name, :email);
-- find_member
SELECT id, name FROM person WHERE lower(email) = lower(:email);
-- add_court
INSERT INTO court (name, cents) VALUES (:name, :price::numeric * 100);
-- list_courts
SELECT id, name, cents / 100.0 AS price FROM court ORDER BY name;
-- change_price
UPDATE court SET cents = :price::numeric * 100 WHERE id = :court_id;
-- book
INSERT INTO reservation (who, court, starts_at, cents)
VALUES (:member_id, :court_id, :starts_at, (SELECT cents FROM court WHERE id = :court_id));
-- cancel_booking
UPDATE reservation SET active = NULL WHERE id = :booking_id;
-- member_bookings
SELECT r.id, c.name AS court, r.starts_at, r.cents / 100.0 AS price_paid, r.active IS NULL AS cancelled
FROM reservation r JOIN court c ON c.id = r.court WHERE r.who = :member_id ORDER BY r.starts_at DESC;
-- court_report
SELECT c.name AS court, count(r.active) AS hours,
  coalesce(sum(r.cents) FILTER (WHERE r.active), 0) / 100.0 AS earned
FROM court c LEFT JOIN reservation r ON r.court = c.id GROUP BY c.id ORDER BY 3 DESC;`,
    },
  },
  wrong: [
    ["emails can repeat", "one-email", "NOT NULL UNIQUE", "NOT NULL"],
    [
      "nothing stops a double booking",
      "double-booking",
      "CREATE UNIQUE INDEX",
      "CREATE INDEX",
    ],
    [
      "one booking an hour for the whole club",
      "double-booking",
      "(court_id, starts_at)",
      "(starts_at)",
    ],
    [
      "any minute will do",
      "on-the-hour",
      "CHECK (extract(minute FROM starts_at) = 0 AND extract(second FROM starts_at) = 0)",
      "",
    ],
    ["no link to member", "real-member", "REFERENCES member (id)", ""],
    [
      "cancelled hours stay taken",
      "cancel",
      "(court_id, starts_at) WHERE cancelled_at IS NULL",
      "(court_id, starts_at)",
    ],
    [
      "cancelling deletes",
      "cancel",
      "UPDATE booking SET cancelled_at = now() WHERE id = :booking_id AND cancelled_at IS NULL",
      "DELETE FROM booking WHERE id = :booking_id",
    ],
    [
      "shows today's price",
      "price-kept",
      "b.price_paid, b",
      "c.price AS price_paid, b",
    ],
    [
      "first booked, first shown",
      "newest-first",
      "b.starts_at DESC",
      "b.id DESC",
    ],
    [
      "shows everyone's bookings",
      "newest-first",
      "WHERE b.member_id = :member_id",
      "WHERE :member_id::bigint > 0",
    ],
    ["hides empty courts", "report", "LEFT JOIN", "JOIN"],
    [
      "counts cancelled hours",
      "report",
      "b.court_id = c.id AND b.cancelled_at IS NULL",
      "b.court_id = c.id",
    ],
    [
      "earned can be NULL",
      "report",
      "coalesce(sum(b.price_paid), 0)",
      "sum(b.price_paid)",
    ],
  ],
};

export const ANSWERS: Record<string, UnitAnswers> = {
  "01-entities": entities,
  "02-one-to-many": oneToMany,
  "03-many-to-many": manyToMany,
  "04-constraints": constraints,
  "05-historical-values": historicalValues,
  "06-upserts": upserts,
  "07-joins-and-aggregates": joins,
  "08-indexes": indexes,
  "09-write-load": writeLoad,
  "10-review": review,
};
