"use client";

import { useMemo, useState } from "react";
import UiIcon from "./UiIcon";

export type CodeLanguage = "shell" | "ts" | "tsx" | "js" | "vue" | "svelte" | "dart" | "html" | "json" | "text";

type Kind = "plain" | "com" | "str" | "kw" | "num" | "tag" | "attr" | "punc";

interface Token {
  text: string;
  kind: Kind;
}

const MARKUP = new Set<CodeLanguage>(["html", "tsx", "vue", "svelte"]);

const JS_KEYWORDS =
  "import from export default function return const let var await async new if else for of in class extends this true false null undefined type interface as".split(
    " ",
  );

const KEYWORDS: Partial<Record<CodeLanguage, string[]>> = {
  js: JS_KEYWORDS,
  ts: [...JS_KEYWORDS, "satisfies", "string", "number", "boolean", "Record", "Promise"],
  tsx: [...JS_KEYWORDS, "string", "number", "boolean"],
  vue: JS_KEYWORDS,
  svelte: JS_KEYWORDS,
  json: ["true", "false", "null"],
  shell: "npm npx pnpm yarn git cd node curl flutter dart pub install run add clone dev build".split(" "),
  dart: "import class extends final const required this super key return null if else new override build Widget StatelessWidget BuildContext Color double String bool".split(
    " ",
  ),
};

/**
 * A tiny scanner - enough for the snippets on these pages, and dependency
 * free. It understands comments, strings, numbers, keywords and (for markup)
 * tag names vs attributes.
 */
function tokenize(code: string, lang: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  const markup = MARKUP.has(lang);
  const keywords = new Set(KEYWORDS[lang] ?? []);
  // Plain text has no comment syntax - a URL's // must stay plain.
  const lineComment = lang === "text" ? null : lang === "shell" ? /^#[^\n]*/ : /^\/\/[^\n]*/;
  let i = 0;
  let insideTag = false;
  let tagWord = 0;

  const push = (text: string, kind: Kind) => tokens.push({ text, kind });

  while (i < code.length) {
    const rest = code.slice(i);
    let match = /^\s+/.exec(rest);
    if (match) {
      push(match[0], "plain");
      i += match[0].length;
      continue;
    }
    match = /^<!--[\s\S]*?-->/.exec(rest) ?? /^\/\*[\s\S]*?\*\//.exec(rest) ?? lineComment?.exec(rest) ?? null;
    if (match) {
      push(match[0], "com");
      i += match[0].length;
      continue;
    }
    match = /^("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)/.exec(rest);
    if (match) {
      push(match[0], "str");
      i += match[0].length;
      continue;
    }
    match = /^\d[\d.]*/.exec(rest);
    if (match) {
      push(match[0], "num");
      i += match[0].length;
      continue;
    }
    match = /^[A-Za-z_$@][\w$.@-]*/.exec(rest);
    if (match) {
      const word = match[0];
      if (markup && insideTag) {
        push(word, tagWord === 0 ? "tag" : "attr");
        tagWord += 1;
      } else if (keywords.has(word) || keywords.has(word.replace(/^@/, ""))) {
        push(word, "kw");
      } else {
        push(word, "plain");
      }
      i += word.length;
      continue;
    }
    const ch = code[i];
    if (markup) {
      if (ch === "<") {
        insideTag = true;
        tagWord = 0;
      } else if (ch === ">") {
        insideTag = false;
      }
    }
    push(ch, "punc");
    i += 1;
  }

  return tokens;
}

/** A code sample with a language-aware tint and a working copy button. */
export default function CodeBlock({
  code,
  language = "text",
  title,
  onToast,
}: {
  code: string;
  language?: CodeLanguage;
  /** Shown in the header, e.g. a filename or "Terminal". */
  title?: string;
  onToast?: (message: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const tokens = useMemo(() => tokenize(code, language), [code, language]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onToast?.("Copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      onToast?.("Could not access the clipboard");
    }
  };

  return (
    <figure className="code-block">
      <figcaption className="code-head">
        <span className="code-title">{title ?? language}</span>
        <button type="button" className="code-copy" onClick={copy} aria-label={copied ? "Copied" : "Copy code"}>
          <UiIcon name={copied ? "checkmark" : "copy"} size={13} strokeWidth={2} />
        </button>
      </figcaption>
      <pre className="code-pre">
        <code>
          {tokens.map((token, index) =>
            token.kind === "plain" || token.kind === "punc" ? (
              token.text
            ) : (
              <span key={index} className={`tok-${token.kind}`}>
                {token.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </figure>
  );
}
