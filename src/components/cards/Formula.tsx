import katex from "katex";
import "katex/dist/katex.min.css";

/** KaTeX's own marker for TeX it could not parse when `throwOnError` is off. */
const PARSE_ERROR = 'class="katex-error"';

function toHtml(tex: string, display: boolean): string | null {
  try {
    const html = katex.renderToString(tex, { throwOnError: false, displayMode: display });
    return html.includes(PARSE_ERROR) ? null : html;
  } catch {
    return null;
  }
}

/**
 * A TeX formula rendered by KaTeX (`trust` stays off, so model-written TeX cannot add links or HTML).
 * TeX that does not parse, or a KaTeX failure, shows the raw string in a `<code>` element instead.
 */
export function Formula({ tex, display = true }: { tex: string; display?: boolean }) {
  const html = toHtml(tex, display);
  if (html === null) {
    return (
      <code dir="ltr" className="block font-mono text-[15px] break-all text-ink/85">
        {tex}
      </code>
    );
  }
  return <span dir="ltr" className="block text-[1.05rem]" dangerouslySetInnerHTML={{ __html: html }} />;
}
