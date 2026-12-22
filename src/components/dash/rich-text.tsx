"use client";
import Image from "@tiptap/extension-image";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import * as I from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { upload } from "./image-input";
export function RichText({ value, onChange, label }: { value: string; onChange: (h: string) => void; label: string }) {
  const [raw] = useState(() => /<table/i.test(value)),
    [picker, setPicker] = useState<HTMLInputElement | null>(null);
  const ed = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } }), Image],
    content: raw ? "" : value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
    editorProps: {
      attributes: {
        class: "prose-ekt min-h-56 max-w-none px-4 py-3 outline-none",
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
      },
    },
  });
  if (raw)
    return (
      <div>
        <textarea
          aria-label={label}
          className="field min-h-72 font-mono !text-sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <p className="mt-1 text-sm text-muted-foreground">
          This text has a table, so it opens as HTML to keep the table intact.
        </p>
      </div>
    );
  const b = (l: string, Ic: I.LucideIcon, f: () => void, on = false) => (
    <button
      key={l}
      type="button"
      aria-label={l}
      title={l}
      aria-pressed={on}
      onClick={f}
      className="grid size-9 place-items-center rounded-md hover:bg-muted aria-pressed:bg-navy aria-pressed:text-white"
    >
      <Ic className="size-4" />
    </button>
  );
  return (
    <div className="overflow-hidden rounded-lg border border-input bg-white">
      {ed && (
        <div className="flex flex-wrap gap-0.5 border-b border-border p-1.5" role="toolbar" aria-label="Formatting">
          {b(
            "Heading",
            I.Heading2,
            () => ed.chain().focus().toggleHeading({ level: 2 }).run(),
            ed.isActive("heading", { level: 2 }),
          )}
          {b(
            "Smaller heading",
            I.Heading3,
            () => ed.chain().focus().toggleHeading({ level: 3 }).run(),
            ed.isActive("heading", { level: 3 }),
          )}
          {b("Bold", I.Bold, () => ed.chain().focus().toggleBold().run(), ed.isActive("bold"))}
          {b("Italic", I.Italic, () => ed.chain().focus().toggleItalic().run(), ed.isActive("italic"))}
          {b("Bullet list", I.List, () => ed.chain().focus().toggleBulletList().run(), ed.isActive("bulletList"))}
          {b(
            "Numbered list",
            I.ListOrdered,
            () => ed.chain().focus().toggleOrderedList().run(),
            ed.isActive("orderedList"),
          )}
          {b("Quote", I.TextQuote, () => ed.chain().focus().toggleBlockquote().run(), ed.isActive("blockquote"))}
          {b(
            "Link",
            I.Link,
            () => {
              const u = window.prompt("Link address (leave empty to remove)", ed.getAttributes("link").href ?? "");
              if (u === null) return;
              if (u) ed.chain().focus().extendMarkRange("link").setLink({ href: u }).run();
              else ed.chain().focus().unsetLink().run();
            },
            ed.isActive("link"),
          )}
          {b("Insert image", I.ImagePlus, () => picker?.click())}
          {b("Undo", I.Undo2, () => ed.chain().focus().undo().run())}
          {b("Redo", I.Redo2, () => ed.chain().focus().redo().run())}
          <input
            ref={setPicker}
            type="file"
            hidden
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const r = await upload(f);
              if ("url" in r)
                ed.chain()
                  .focus()
                  .setImage({ src: r.url, alt: window.prompt("Describe the image") ?? "" })
                  .run();
              else toast.error(r.error);
            }}
          />
        </div>
      )}
      <EditorContent editor={ed} />
    </div>
  );
}
