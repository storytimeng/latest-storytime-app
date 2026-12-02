"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import BubbleMenuExtension from "@tiptap/extension-bubble-menu";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Quote,
  Undo,
  Redo,
  Strikethrough,
  Mic,
  Link2,
  Unlink,
} from "lucide-react";
import { Button } from "@heroui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@heroui/popover";
import { cn } from "@/lib/utils";
import { Magnetik_Regular, Magnetik_Medium } from "@/lib/font";
import React, { useEffect, useMemo, useRef } from "react";

/** Returns true when an HTML string has no meaningful text (e.g. "", "<p></p>", "<p><br></p>"). */
function isEmptyRichHtml(html?: string | null): boolean {
  if (!html) return true;
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim() === "";
}

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: string;
}

const MenuButton = ({
  onClick,
  isActive = false,
  disabled = false,
  children,
  title,
}: {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  title?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={cn(
      "p-1.5 rounded-md transition-colors hover:bg-gray-100 text-gray-600",
      isActive && "bg-primary-shade-1/20 text-primary-colour",
      disabled && "opacity-50 cursor-not-allowed",
    )}
  >
    {children}
  </button>
);

const RichTextEditor = ({
  value,
  onChange,
  placeholder = "Start writing...",
  className,
  minHeight = "min-h-[200px]",
}: RichTextEditorProps) => {
  const bubbleMenuRef = useRef<HTMLDivElement>(null);
  /** Tracks the last HTML emitted via onChange so prop round-trips don't reset the editor. */
  const lastEmittedHtmlRef = useRef(value);
  /** Always calls the latest onChange callback from Tiptap handlers and unmount flush. */
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const extensions = useMemo(
    () => [
      StarterKit.configure({ link: false }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-primary-colour underline cursor-pointer",
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass:
          "first:before:text-gray-400 first:before:content-[attr(data-placeholder)] first:before:float-left first:before:h-0 first:before:pointer-events-none",
      }),
      BubbleMenuExtension.configure({
        element: bubbleMenuRef.current,
      }),
    ],
    [placeholder],
  );

  const editorProps = useMemo(
    () => ({
      attributes: {
        class: cn(
          "prose prose-sm sm:prose-base overflow-auto max-w-none focus:outline-none px-4 py-3",
          Magnetik_Regular.className,
          minHeight,
        ),
      },
    }),
    [minHeight],
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value,
    editorProps,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      lastEmittedHtmlRef.current = html;
      onChangeRef.current(html);
    },
    // Tablet safety net: blur fires before click in the browser event order,
    // so tapping "Publish" or opening a modal captures the latest content even
    // if onUpdate didn't fire (common on iPad Safari / some Android browsers).
    onBlur: ({ editor }) => {
      const html = editor.getHTML();
      if (html !== lastEmittedHtmlRef.current) {
        lastEmittedHtmlRef.current = html;
        onChangeRef.current(html);
      }
    },
  });

  // Keep a ref to the live editor instance so unmount cleanup can flush any pending edits
  // (e.g. when collapsing an Accordion chapter/episode or switching wizard steps).
  const editorRef = useRef(editor);
  editorRef.current = editor;
  useEffect(() => {
    return () => {
      const ed = editorRef.current;
      if (!ed || ed.isDestroyed) return;
      const html = ed.getHTML();
      const hasContent = ed.getText().trim() !== "";
      if (hasContent && html !== lastEmittedHtmlRef.current) {
        lastEmittedHtmlRef.current = html;
        onChangeRef.current(html);
      }
    };
  }, []);

  // Sync external value changes (e.g. async chapter load) without clobbering active edits.
  useEffect(() => {
    if (!editor) return;

    // Prop update came from this editor's own onChange - nothing to apply.
    if (value === lastEmittedHtmlRef.current) return;

    const isEditorEmpty = editor.getText().trim() === "";
    // User is actively editing non-empty content; ignore external prop changes.
    if (editor.isFocused && !isEditorEmpty) return;

    // Never let an empty/placeholder prop ("", null, "<p></p>") wipe real content
    // already in the editor (e.g. when opening a modal steals focus).
    if (isEmptyRichHtml(value) && !isEditorEmpty) return;

    const nextValue = value || "";
    const currentHtml = editor.getHTML();

    if (nextValue === currentHtml) {
      lastEmittedHtmlRef.current = currentHtml;
      return;
    }

    editor.commands.setContent(nextValue, { emitUpdate: false });
    // Store the normalized HTML that TipTap produced so blur won't fire a false dirty diff.
    lastEmittedHtmlRef.current = editor.getHTML();
  }, [value, editor]);

  if (!editor) {
    return null;
  }

  return (
    <div
      className={cn(
        "border border-light-grey-2 rounded-xl overflow-auto bg-white focus-within:ring-2 focus-within:ring-primary-colour/20 focus-within:border-primary-colour transition-all flex flex-col",
        className,
      )}
    >
      {/* Toolbar - Sticky */}
      <div className="flex flex-wrap items-center gap-1 p-2 border-b bg-gray-50/50 border-light-grey-2 sticky top-0 z-10">
        <MenuButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive("bold")}
          title="Bold"
        >
          <Bold size={18} />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive("italic")}
          title="Italic"
        >
          <Italic size={18} />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive("strike")}
          title="Strikethrough"
        >
          <Strikethrough size={18} />
        </MenuButton>

        <div className="w-px h-5 mx-1 bg-gray-300" />

        <MenuButton
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          isActive={editor.isActive("heading", { level: 2 })}
          title="Heading"
        >
          <Heading1 size={18} />
        </MenuButton>
        <MenuButton
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          isActive={editor.isActive("heading", { level: 3 })}
          title="Subheading"
        >
          <Heading2 size={18} />
        </MenuButton>

        <div className="w-px h-5 mx-1 bg-gray-300" />

        <MenuButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive("bulletList")}
          title="Bullet List"
        >
          <List size={18} />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive("orderedList")}
          title="Ordered List"
        >
          <ListOrdered size={18} />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive("blockquote")}
          title="Quote"
        >
          <Quote size={18} />
        </MenuButton>

        <div className="w-px h-5 mx-1 bg-gray-300" />

        <MenuButton
          onClick={() => {
            const previousUrl = editor.getAttributes("link").href as
              | string
              | undefined;
            const url = window.prompt(
              "Enter link URL",
              previousUrl || "https://",
            );
            if (url === null) return;
            if (url === "") {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              return;
            }
            editor
              .chain()
              .focus()
              .extendMarkRange("link")
              .setLink({ href: url })
              .run();
          }}
          isActive={editor.isActive("link")}
          title="Add link"
        >
          <Link2 size={18} />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().unsetLink().run()}
          disabled={!editor.isActive("link")}
          title="Remove link"
        >
          <Unlink size={18} />
        </MenuButton>

        <div className="w-px h-5 mx-1 bg-gray-300" />

        <MenuButton
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          title="Undo"
        >
          <Undo size={18} />
        </MenuButton>
        <MenuButton
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          title="Redo"
        >
          <Redo size={18} />
        </MenuButton>

        <div className="w-px h-5 mx-1 bg-gray-300" />

        {/* TTS Directives Menu */}
        <Popover placement="bottom">
          <PopoverTrigger>
            <button
              type="button"
              className="p-1.5 rounded-md transition-colors hover:bg-gray-100 text-gray-600 focus:outline-none"
              title="TTS Directives"
            >
              <Mic size={18} />
            </button>
          </PopoverTrigger>
          <PopoverContent className="p-2 w-48">
            <div className="flex flex-col gap-2">
              <span
                className={`text-xs text-gray-400 font-medium ${Magnetik_Medium.className}`}
              >
                TTS Controls
              </span>

              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 uppercase">Pause</p>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[delay=500]] ")
                        .run()
                    }
                  >
                    0.5s
                  </Button>
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[delay=1000]] ")
                        .run()
                    }
                  >
                    1s
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 uppercase">Speed</p>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[rate=0.75]] ")
                        .run()
                    }
                  >
                    0.75x
                  </Button>
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[rate=default]] ")
                        .run()
                    }
                  >
                    Normal
                  </Button>
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[rate=1.25]] ")
                        .run()
                    }
                  >
                    1.25x
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 uppercase">Volume</p>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[volume=0.5]] ")
                        .run()
                    }
                  >
                    Low
                  </Button>
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[volume=default]] ")
                        .run()
                    }
                  >
                    Normal
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 uppercase">Skip</p>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[skip=true]] ")
                        .run()
                    }
                  >
                    Start
                  </Button>
                  <Button
                    size="sm"
                    variant="flat"
                    className="h-6 text-xs w-full"
                    onPress={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(" [[skip=false]] ")
                        .run()
                    }
                  >
                    End
                  </Button>
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <EditorContent editor={editor} />

      {/* Bubble Menu for quick edits */}
      <div
        ref={bubbleMenuRef}
        className="flex items-center gap-1 p-1 bg-white border shadow-lg rounded-lg border-light-grey-2"
        style={{ visibility: "hidden" }}
      >
        {editor && (
          <>
            <MenuButton
              onClick={() => editor.chain().focus().toggleBold().run()}
              isActive={editor.isActive("bold")}
            >
              <Bold size={16} />
            </MenuButton>
            <MenuButton
              onClick={() => editor.chain().focus().toggleItalic().run()}
              isActive={editor.isActive("italic")}
            >
              <Italic size={16} />
            </MenuButton>
            <MenuButton
              onClick={() => editor.chain().focus().toggleStrike().run()}
              isActive={editor.isActive("strike")}
            >
              <Strikethrough size={16} />
            </MenuButton>
          </>
        )}
      </div>
    </div>
  );
};

export default RichTextEditor;
