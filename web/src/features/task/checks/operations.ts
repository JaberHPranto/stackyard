export type Statement = {
  /** SQL with $1, $2... where the learner wrote names. */
  sql: string;
  /** The name behind each number, in order. */
  params: string[];
};

export type Operations = Map<string, Statement[]>;

/** The file can't be split up, so no check can run. */
export class OperationsError extends Error {}

const HEADING = /^\s*--\s*(\w+)\s*$/;

/** Splits operations.sql at each comment that holds only an operation's name. */
export function parseOperations(text: string, names: string[]): Operations {
  const found = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of text.split(/\r?\n/)) {
    const name = HEADING.exec(line)?.[1];
    if (name && names.includes(name)) {
      if (found.has(name)) {
        throw new OperationsError(`"-- ${name}" is in the file twice.`);
      }
      current = [];
      found.set(name, current);
    } else {
      current?.push(line);
    }
  }
  const missing = names.find((name) => !found.has(name));
  if (missing) {
    throw new OperationsError(
      `"-- ${missing}" is missing. Put that comment on its own line above the operation's SQL.`,
    );
  }
  return new Map(
    [...found].map(([name, lines]) => [name, toStatements(lines.join("\n"))]),
  );
}

// Names and semicolons don't count inside strings, quoted names or comments.
// A cast such as `::text` isn't a name either.
const TOKEN =
  /(?<comment>--[^\n]*|\/\*[\s\S]*?\*\/)|(?<literal>'(?:[^']|'')*'|"(?:[^"]|"")*"|\$(?<tag>\w*)\$[\s\S]*?\$\k<tag>\$|::|:=)|:(?<param>[a-z_]\w*)|(?<end>;)/gi;

/**
 * Splits SQL into statements and swaps each `:name` for a numbered parameter,
 * so values travel beside the SQL and are never pasted into it.
 */
export function toStatements(text: string): Statement[] {
  const statements: Statement[] = [];
  let sql = "";
  let params: string[] = [];
  let from = 0;

  const finish = () => {
    if (sql.trim()) statements.push({ sql: sql.trim(), params });
    sql = "";
    params = [];
  };

  for (const match of text.matchAll(TOKEN)) {
    const { comment, param, end } = match.groups ?? {};
    sql += text.slice(from, match.index);
    from = match.index + match[0].length;
    if (end) {
      finish();
    } else if (comment) {
      sql += " ";
    } else if (param) {
      // Every use gets its own number, because two uses can need two types.
      params.push(param);
      sql += `$${params.length}`;
    } else {
      sql += match[0];
    }
  }
  sql += text.slice(from);
  finish();
  return statements;
}
