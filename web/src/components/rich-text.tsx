import { Fragment } from "react";

/** Renders the two marks lesson text may use: `code` and **bold**, which can hold code. */
export function RichText({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, index) => {
    const key = index;
    if (part.startsWith("`")) {
      return (
        <code key={key} className="font-medium font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**"))
      return (
        <strong key={key}>
          <RichText text={part.slice(2, -2)} />
        </strong>
      );
    return <Fragment key={key}>{part}</Fragment>;
  });
}
