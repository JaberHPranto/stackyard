import { Fragment } from "react";

const KEYWORDS =
  /\b(CHECK|BETWEEN|UNIQUE|DEFAULT|UPDATE|SET|CONFLICT|DO|LEFT|GROUP BY|COALESCE|NULLIF|IS|OR|GENERATED|ALWAYS|IDENTITY|AS|CREATE|TABLE|INDEX|ON|NOT|NULL|PRIMARY|KEY|REFERENCES|DELETE|CASCADE|RESTRICT|INSERT|INTO|VALUES|SELECT|FROM|JOIN|WHERE|AND|ORDER BY)\b/;

/** Short, read-only SQL. Anything editable uses SqlEditor. */
export function SqlText({ sql }: { sql: string }) {
  // Splitting on a capture group puts the keywords at the odd positions.
  return sql.split(KEYWORDS).map((part, index) => {
    const isKeyword = index % 2 === 1;
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts come from fixed text and never reorder
      <Fragment key={index}>
        {isKeyword ? <span className="text-learn">{part}</span> : part}
      </Fragment>
    );
  });
}
