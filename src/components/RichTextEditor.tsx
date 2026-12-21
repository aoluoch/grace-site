import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, type LucideIcon, Quote, Redo2, Strikethrough, Underline, Undo2, Unlink,
} from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { isBlank, plainToHtml, toPlainText } from "../lib/richText";
import { safeHref } from "../lib/text";

/** Empty paragraphs left at the end by pressing Enter are not kept. */
const storedValue = (html: string) => (isBlank(html) ? "" : html.replace(/(<p><\/p>)+$/, ""));

function ToolButton({ label, icon: Icon, active, disabled, onClick }: { label: string; icon: LucideIcon; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      // Keeps the text selection while the button is pressed.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex size-9 items-center justify-center rounded-[5px] transition-colors disabled:opacity-35 ${active ? "bg-navy text-white" : "text-navy hover:bg-mist"}`}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}

/**
 * A formatting editor for longer text. Its value is sent with the surrounding
 * form under `name`, as the small set of HTML tags the shop knows how to show.
 */
export function RichTextEditor({ label, name, defaultValue, hint, maxLength = 20000, onChange }: {
  label: string;
  name: string;
  defaultValue?: string | null;
  hint?: string;
  /** The most characters of stored HTML the database accepts. */
  maxLength?: number;
  /** Called with the stored value whenever it changes. */
  onChange?: (value: string) => void;
}) {
  const labelId = useId();
  const hintId = useId();
  const [html, setHtml] = useState(() => plainToHtml(defaultValue));
  const [linking, setLinking] = useState<string | null>(null);
  const [linkProblem, setLinkProblem] = useState<string | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", protocols: ["mailto", "tel"], HTMLAttributes: { rel: null, target: null } },
      }),
    ],
    content: html,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        ...(hint ? { "aria-describedby": hintId } : {}),
        class: "rich-text min-h-48 px-3.5 py-3 text-sm leading-[22px] focus:outline-none",
      },
    },
    onUpdate: ({ editor: current }) => {
      const next = current.getHTML();
      setHtml(next);
      onChange?.(storedValue(next));
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      underline: current?.isActive("underline") ?? false,
      strike: current?.isActive("strike") ?? false,
      h3: current?.isActive("heading", { level: 3 }) ?? false,
      h4: current?.isActive("heading", { level: 4 }) ?? false,
      bullet: current?.isActive("bulletList") ?? false,
      ordered: current?.isActive("orderedList") ?? false,
      quote: current?.isActive("blockquote") ?? false,
      link: current?.isActive("link") ?? false,
      undo: current?.can().undo() ?? false,
      redo: current?.can().redo() ?? false,
    }),
  });

  const chain = () => editor!.chain().focus();

  const openLink = () => {
    setLinkProblem(null);
    setLinking((editor?.getAttributes("link").href as string | undefined) ?? "https://");
  };

  const saveLink = (event?: FormEvent) => {
    event?.preventDefault();
    const value = (linking ?? "").trim();
    const href = safeHref(/^(https?:|mailto:|tel:)/i.test(value) ? value : `https://${value}`);
    if (!href || href === "https://") return setLinkProblem("Enter a web address, an email (mailto:) or a phone number (tel:).");
    if (editor?.state.selection.empty && !state?.link) {
      chain().insertContent({ type: "text", text: value.replace(/^(mailto:|tel:)/i, ""), marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      chain().extendMarkRange("link").setLink({ href }).run();
    }
    setLinking(null);
  };

  const stored = storedValue(html);
  const words = toPlainText(stored).split(" ").filter(Boolean).length;

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-[13px] leading-[19px] font-semibold">{label}</span>
      <div className="overflow-hidden rounded-[5px] border border-line bg-white focus-within:border-navy focus-within:ring-2 focus-within:ring-navy/15">
        <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap items-center gap-0.5 border-b border-line bg-ivory px-1.5 py-1">
          <ToolButton label="Bold" icon={Bold} active={state?.bold} onClick={() => chain().toggleBold().run()} />
          <ToolButton label="Italic" icon={Italic} active={state?.italic} onClick={() => chain().toggleItalic().run()} />
          <ToolButton label="Underline" icon={Underline} active={state?.underline} onClick={() => chain().toggleUnderline().run()} />
          <ToolButton label="Strikethrough" icon={Strikethrough} active={state?.strike} onClick={() => chain().toggleStrike().run()} />
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
          <ToolButton label="Heading" icon={Heading2} active={state?.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
          <ToolButton label="Subheading" icon={Heading3} active={state?.h4} onClick={() => chain().toggleHeading({ level: 4 }).run()} />
          <ToolButton label="Bulleted list" icon={List} active={state?.bullet} onClick={() => chain().toggleBulletList().run()} />
          <ToolButton label="Numbered list" icon={ListOrdered} active={state?.ordered} onClick={() => chain().toggleOrderedList().run()} />
          <ToolButton label="Quote" icon={Quote} active={state?.quote} onClick={() => chain().toggleBlockquote().run()} />
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
          <ToolButton label={state?.link ? "Edit link" : "Add link"} icon={Link2} active={state?.link} onClick={openLink} />
          {state?.link && <ToolButton label="Remove link" icon={Unlink} onClick={() => chain().extendMarkRange("link").unsetLink().run()} />}
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
          <ToolButton label="Undo" icon={Undo2} disabled={!state?.undo} onClick={() => chain().undo().run()} />
          <ToolButton label="Redo" icon={Redo2} disabled={!state?.redo} onClick={() => chain().redo().run()} />
        </div>
        {linking !== null && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2">
            <label htmlFor={`${labelId}-link`} className="text-xs font-semibold">Link to</label>
            <input
              id={`${labelId}-link`}
              autoFocus
              value={linking}
              onChange={(event) => setLinking(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") saveLink(event);
                if (event.key === "Escape") setLinking(null);
              }}
              className="min-h-9 min-w-0 flex-1 rounded-[5px] border border-line px-2 text-sm"
            />
            <button type="button" onClick={() => saveLink()} className="min-h-9 rounded-[5px] bg-navy px-3 text-xs font-semibold text-white">Apply</button>
            <button type="button" onClick={() => setLinking(null)} className="min-h-9 px-2 text-xs font-semibold">Cancel</button>
            {linkProblem && <p role="alert" className="w-full text-xs text-danger">{linkProblem}</p>}
          </div>
        )}
        <EditorContent editor={editor} />
      </div>
      <input type="hidden" name={name} value={stored} />
      <div className="flex flex-wrap justify-between gap-2 text-xs leading-[17px] text-muted">
        {hint && <span id={hintId}>{hint}</span>}
        <span className={stored.length > maxLength ? "font-semibold text-danger" : ""}>
          {stored.length > maxLength ? "Too long. Please shorten it." : `${words} ${words === 1 ? "word" : "words"}`}
        </span>
      </div>
    </div>
  );
}
