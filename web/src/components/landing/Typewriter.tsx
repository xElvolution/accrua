"use client";
import { useEffect, useState } from "react";

export function Typewriter({
  words,
  className = "",
  caretClassName = "",
  holdMs = 1900,
}: {
  words: string[];
  className?: string;
  caretClassName?: string;
  holdMs?: number;
}) {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState(words[0] ?? "");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[wordIndex] ?? "";
    let timer: ReturnType<typeof setTimeout>;

    if (!deleting && text === current) {
      timer = setTimeout(() => setDeleting(true), holdMs);
    } else if (deleting && text === "") {
      setDeleting(false);
      setWordIndex((i) => (i + 1) % words.length);
    } else {
      const next = deleting
        ? current.slice(0, Math.max(0, text.length - 1))
        : current.slice(0, text.length + 1);
      timer = setTimeout(() => setText(next), deleting ? 45 : 75);
    }

    return () => clearTimeout(timer);
  }, [text, deleting, wordIndex, words, holdMs]);

  return (
    <span className="inline-flex items-baseline whitespace-nowrap">
      <span className={className}>{text || "\u00A0"}</span>
      <span className={"caret " + caretClassName} aria-hidden />
    </span>
  );
}
