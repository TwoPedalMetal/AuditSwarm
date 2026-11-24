import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { STATUS_LABEL, BANNER, FICTIONAL } from "../format.js";

// react-markdown without rehype-raw never renders raw HTML from model output; links are
// rendered as plain text spans so model output can't send the user anywhere.
const MD_COMPONENTS = { a: ({ children }) => <span className="md-link">{children}</span>, img: () => null };
export function Markdown({ text }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD_COMPONENTS} skipHtml>
        {text || ""}
      </ReactMarkdown>
    </div>
  );
}

export function Avatar({ agent, size = "md" }) {
  return (
    <span className={`avatar avatar-${size} c-${agent?.color || "grey"}`} aria-hidden="true">
      {(agent?.persona || "?")[0]}
    </span>
  );
}

export function ModelBadge({ model, fast }) {
  if (!model) return null;
  return (
    <span className={`badge m-${model}`}>
      {model}
      {fast ? " · fast" : ""}
    </span>
  );
}

export function StatusPill({ status }) {
  return <span className={`pill-status st-${status}`}>{STATUS_LABEL[status] || status}</span>;
}

export function DraftBanner() {
  return (
    <p className="draft-banner" role="note">
      {BANNER}
    </p>
  );
}

export function FictionalBadge() {
  return <span className="fictional">{FICTIONAL}</span>;
}

export function FictionalNotice({ sample }) {
  if (!sample?.fictional) return null;
  return (
    <p className="fictional-notice" role="note">
      <FictionalBadge /> {sample.label} is invented sample data, not a real business.
    </p>
  );
}

export function ExternalLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}
