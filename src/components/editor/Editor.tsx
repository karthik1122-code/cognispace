import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent, type Editor as TiptapEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details';
import {
  Heading1, Heading2, Heading3, List, ListOrdered, ListChecks, Code2, Quote, Minus, ChevronRight, Sparkles, Bold, Italic, Code, Strikethrough,
} from 'lucide-react';
import { TextSelection } from '@tiptap/pm/state';
import { cn } from '../../lib/cn';
import { Dogear } from '../landing/Logo';
import { foldedLines, lineText, redrawFolds } from './foldedLines';

interface EditorProps {
  initialContent: string;
  onChange: (html: string) => void;
  onAskAI: (prompt: string) => void;
  onSlashUsed?: () => void;
  /** Whether a line already has a task made from it. */
  foldState?: (text: string) => 'open' | 'done' | null;
  /** Makes a task from one line, or opens the board if it already has one. */
  onFold?: (text: string) => void;
}

type Line = { top: number; height: number; text: string };

interface SlashItem {
  key: string;
  label: string;
  hint: string;
  keywords: string;
  icon: React.ReactNode;
  run: (editor: TiptapEditor, askAI: (p: string) => void) => void;
}

// A new toggle starts open, replacing the current line's block, with the cursor in its title.
// It is inserted closed and opened in a second step: the details node view's own first-render
// timer would otherwise flip an already-open toggle back to closed.
function insertToggle(e: TiptapEditor) {
  const { $from } = e.state.selection;
  const block = $from.node($from.depth);
  const start = $from.before($from.depth);
  const keep = block.content.size ? [{ type: 'paragraph', content: block.content.toJSON() }] : [{ type: 'paragraph' }];
  e.chain().focus()
    .insertContentAt({ from: start, to: start + block.nodeSize }, {
      type: 'details', attrs: { open: false },
      content: [{ type: 'detailsSummary' }, { type: 'detailsContent', content: keep }],
    })
    .setTextSelection(start + 2)
    .run();
  e.commands.command(({ tr }) => { tr.setNodeMarkup(start, undefined, { open: true }); return true; });
}

const ITEMS: SlashItem[] = [
  { key: 'ai', label: 'Ask AI', hint: 'Generate or edit with Copilot', keywords: 'ai gpt gemini write copilot', icon: <Sparkles size={15} className="text-accent" />, run: (_e, ask) => ask('') },
  { key: 'h1', label: 'Heading 1', hint: 'Big section title', keywords: 'h1 title heading', icon: <Heading1 size={15} />, run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  { key: 'h2', label: 'Heading 2', hint: 'Medium section title', keywords: 'h2 heading', icon: <Heading2 size={15} />, run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { key: 'h3', label: 'Heading 3', hint: 'Small section title', keywords: 'h3 heading', icon: <Heading3 size={15} />, run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { key: 'task', label: 'To-do list', hint: 'Track tasks with checkboxes', keywords: 'todo task check', icon: <ListChecks size={15} />, run: (e) => e.chain().focus().toggleTaskList().run() },
  { key: 'bullet', label: 'Bulleted list', hint: 'A simple list', keywords: 'bullet list ul', icon: <List size={15} />, run: (e) => e.chain().focus().toggleBulletList().run() },
  { key: 'ordered', label: 'Numbered list', hint: 'An ordered list', keywords: 'number ordered ol', icon: <ListOrdered size={15} />, run: (e) => e.chain().focus().toggleOrderedList().run() },
  { key: 'toggle', label: 'Toggle', hint: 'Collapsible section', keywords: 'toggle details collapse', icon: <ChevronRight size={15} />, run: insertToggle },
  { key: 'quote', label: 'Quote', hint: 'Highlight a passage', keywords: 'quote blockquote', icon: <Quote size={15} />, run: (e) => e.chain().focus().toggleBlockquote().run() },
  { key: 'code', label: 'Code block', hint: 'Monospaced snippet', keywords: 'code pre snippet', icon: <Code2 size={15} />, run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { key: 'hr', label: 'Divider', hint: 'Separate sections', keywords: 'divider hr line', icon: <Minus size={15} />, run: (e) => e.chain().focus().setHorizontalRule().run() },
];

// The menu sits below the cursor, or above it when there is no room (for example near the
// bottom of the screen, where the demo banner is).
type SlashState = { from: number; query: string; left: number; maxHeight: number; top?: number; bottom?: number };
const MENU_MAX_H = 320;
const BOTTOM_CLEARANCE = 88; // keeps clear of the bottom demo banner
function placeMenu(c: { top: number; bottom: number; left: number }) {
  const left = Math.max(8, Math.min(c.left, window.innerWidth - 300));
  const below = window.innerHeight - BOTTOM_CLEARANCE - (c.bottom + 6);
  const above = c.top - 6 - 8;
  if (below >= MENU_MAX_H || below >= above) return { top: c.bottom + 6, left, maxHeight: Math.max(120, Math.min(MENU_MAX_H, below)) };
  return { bottom: window.innerHeight - c.top + 6, left, maxHeight: Math.max(120, Math.min(MENU_MAX_H, above)) };
}

export function Editor({ initialContent, onChange, onAskAI, onSlashUsed, foldState, onFold }: EditorProps) {
  const [line, setLine] = useState<Line | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const foldStateRef = useRef(foldState);
  const foldRef = useRef(onFold);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [index, setIndex] = useState(0);
  const [sel, setSel] = useState<{ top: number; left: number; text: string } | null>(null);

  // Handlers read the latest state through refs so TipTap's one-time config never goes stale.
  const slashRef = useRef(slash);
  const indexRef = useRef(index);
  const matchesRef = useRef<SlashItem[]>(ITEMS);
  const askRef = useRef(onAskAI);
  const changeRef = useRef(onChange);
  const dismissedRef = useRef<number | null>(null);

  // Update the ref at once as well as the state, so keys pressed before React re-renders see the menu.
  const showSlash = (next: SlashState | null) => { slashRef.current = next; setSlash(next); };

  // The menu is worked out from the text before the cursor on every change, so it cannot miss
  // fast typing: a "/" at the start of a line or after a space, with no space after it, shows the menu.
  // Code blocks are skipped so paths like "src/app" can be typed there.
  const syncSlash = (ed: TiptapEditor) => {
    const { empty, $from, head } = ed.state.selection;
    const inCode = $from.parent.type.spec.code;
    const before = empty && !inCode ? $from.parent.textContent.slice(0, $from.parentOffset) : '';
    const m = /(?:^|\s)\/(\S*)$/.exec(before);
    if (!m) { dismissedRef.current = null; if (slashRef.current) showSlash(null); return; }
    const from = head - m[1].length - 1; // where the "/" is
    if (dismissedRef.current === from) return; // closed with Escape: stay closed until the line changes
    const cur = slashRef.current;
    if (cur && cur.from === from) {
      if (cur.query !== m[1]) { showSlash({ ...cur, query: m[1] }); setIndex(0); }
      return;
    }
    setIndex(0);
    showSlash({ from, query: m[1], ...placeMenu(ed.view.coordsAtPos(from)) });
  };

  const matches = useMemo(() => {
    const q = slash?.query.toLowerCase().trim() ?? '';
    return q ? ITEMS.filter((i) => `${i.label} ${i.keywords}`.toLowerCase().includes(q)) : ITEMS;
  }, [slash?.query]);
  useLayoutEffect(() => {
    slashRef.current = slash;
    indexRef.current = index;
    askRef.current = onAskAI;
    changeRef.current = onChange;
    matchesRef.current = matches;
    foldStateRef.current = foldState;
    foldRef.current = onFold;
  });

  /** The line of notes at a position, if it can become a task: not a heading, code or a toggle title. */
  const lineAt = (ed: TiptapEditor, pos: number): Line | null => {
    const $p = ed.state.doc.resolve(pos);
    if ($p.parent.type.name !== 'paragraph') return null;
    const text = lineText($p.parent.textContent), dom = ed.view.nodeDOM($p.before($p.depth));
    if (text.length < 3 || !(dom instanceof HTMLElement) || !wrap.current) return null;
    const r = dom.getBoundingClientRect();
    return { top: r.top - wrap.current.getBoundingClientRect().top, height: r.height, text };
  };
  const track = (e: React.MouseEvent) => {
    if (!editor || !onFold || (e.target as HTMLElement).closest('[data-fold]')) return;
    const box = editor.view.dom.getBoundingClientRect();
    const at = editor.view.posAtCoords({ left: Math.min(e.clientX, box.left + 90), top: e.clientY });
    setLine(at ? lineAt(editor, at.pos) : null);
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Details.configure({ persist: true, HTMLAttributes: { class: 'toggle-block' } }),
      DetailsSummary,
      DetailsContent,
      // eslint-disable-next-line react-hooks/refs -- read when the page is drawn, not while rendering
      foldedLines((t) => foldStateRef.current?.(t) ?? null),
      Placeholder.configure({
        includeChildren: true,
        // Nested blocks (list items, toggle bodies) stay quiet; only top-level lines and toggle titles get a hint.
        placeholder: ({ editor: ed, node, pos }) => {
          if (node.type.name === 'detailsSummary') return 'Toggle title';
          return ed.state.doc.resolve(pos).depth === 0 ? "Write, or press '/' for commands" : '';
        },
      }),
    ],
    content: initialContent || '<p></p>',
    editorProps: {
      attributes: { class: 'doc-editor', spellcheck: 'true' },
      handleKeyDown: (view, event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && foldRef.current) {
          // The editor hears about a click slightly late, so ask the browser where the cursor is.
          const dom = window.getSelection();
          const at = dom?.anchorNode && view.dom.contains(dom.anchorNode) ? view.posAtDOM(dom.anchorNode, dom.anchorOffset) : view.state.selection.from;
          const $from = view.state.doc.resolve(at);
          const text = lineText($from.parent.textContent);
          if ($from.parent.type.name === 'paragraph' && text.length >= 3) { event.preventDefault(); foldRef.current(text); return true; }
        }
        // Enter in an open toggle's title moves into its empty first line instead of adding another one.
        if (event.key === 'Enter' && !event.shiftKey && !slashRef.current) {
          const { $from, empty } = view.state.selection;
          if (empty && $from.parent.type.name === 'detailsSummary' && $from.parentOffset === $from.parent.content.size) {
            const details = $from.node($from.depth - 1);
            const contentPos = $from.after($from.depth);
            const body = view.state.doc.nodeAt(contentPos);
            const first = body?.firstChild;
            if (details.attrs.open && first && first.type.name === 'paragraph' && first.content.size === 0) {
              event.preventDefault();
              view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, contentPos + 2)));
              return true;
            }
          }
        }
        const open = slashRef.current;
        if (open) {
          const list = matchesRef.current;
          if (event.key === 'ArrowDown') { event.preventDefault(); setIndex((i) => (i + 1) % Math.max(1, list.length)); return true; }
          if (event.key === 'ArrowUp') { event.preventDefault(); setIndex((i) => (i - 1 + list.length) % Math.max(1, list.length)); return true; }
          if (event.key === 'Enter' || event.key === 'Tab') {
            const item = list[indexRef.current];
            if (item) { event.preventDefault(); runItem(item); return true; }
          }
          if (event.key === 'Escape') { dismissedRef.current = open.from; showSlash(null); return true; }
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      changeRef.current(ed.getHTML());
      syncSlash(ed);
      setLine(lineAt(ed, ed.state.selection.from));
    },
    onSelectionUpdate: ({ editor: ed }) => {
      syncSlash(ed);
      const { from, to, empty } = ed.state.selection;
      if (empty) { setSel(null); setLine(lineAt(ed, from)); return; }
      const text = ed.state.doc.textBetween(from, to, ' ');
      if (!text.trim()) { setSel(null); return; }
      const c = ed.view.coordsAtPos(from);
      setSel({ top: Math.max(8, c.top - 48), left: Math.min(Math.max(8, c.left - 20), window.innerWidth - 340), text });
    },
  });

  function runItem(item: SlashItem) {
    const ed = editor;
    const open = slashRef.current;
    if (!ed || !open) return;
    showSlash(null);
    ed.chain().focus().deleteRange({ from: open.from, to: ed.state.selection.head }).run();
    // "/" typed after some text: the new block starts on its own line instead of converting the text before it.
    if (item.key !== 'ai' && ed.state.selection.$from.parentOffset > 0) {
      if (ed.state.selection.$from.parent.textBetween(ed.state.selection.$from.parentOffset - 1, ed.state.selection.$from.parentOffset) === ' ') {
        ed.commands.deleteRange({ from: ed.state.selection.from - 1, to: ed.state.selection.from });
      }
      ed.commands.splitBlock();
    }
    onSlashUsed?.();
    item.run(ed, (p) => askRef.current(p));
  }

  // Close menus on outside click
  useEffect(() => {
    if (!slash) return;
    const close = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('[data-slash-menu]')) return;
      dismissedRef.current = slashRef.current?.from ?? null;
      showSlash(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [slash]);

  // Tasks changed: mark the lines again.
  useEffect(() => { if (editor && !editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(redrawFolds, true).setMeta('addToHistory', false)); }, [editor, foldState]);

  if (!editor) return null;
  const folded = line ? foldState?.(line.text) : null;

  return (
    <div ref={wrap} className="relative" onMouseMove={track} onMouseLeave={() => setLine(null)}>
      <EditorContent editor={editor} />

      {line && onFold && !slash && (
        <button
          data-fold onMouseDown={(e) => e.preventDefault()} onClick={() => onFold(line.text)}
          title={folded ? 'Open the board' : 'Make a task from this line (⌘↵)'}
          aria-label={folded ? `Open the task for “${line.text}”` : `Fold “${line.text}” into a task`}
          style={{ top: line.top + Math.min(line.height, 28) / 2 - 14 }}
          className={cn('absolute -right-1 z-10 flex h-7 items-center whitespace-nowrap gap-1.5 rounded-md px-2 text-[12.5px] font-medium shadow-[0_0_0_1px_rgb(var(--fg)/.12)] sm:left-full sm:right-auto sm:ml-3', folded ? 'bg-mark text-[#161613]' : 'bg-app text-muted hover:bg-mark hover:text-[#161613]')}
        >
          <Dogear size={13} fold={folded ? '#fff' : undefined} />{folded === 'done' ? 'Done' : folded ? 'On the board' : 'Fold'}
        </button>
      )}

      {slash && (
        <div
          data-slash-menu
          role="listbox"
          aria-label="Insert block"
          style={slash.top !== undefined ? { top: slash.top, left: slash.left, maxHeight: slash.maxHeight } : { bottom: slash.bottom, left: slash.left, maxHeight: slash.maxHeight }}
          className="fixed z-50 w-[280px] animate-pop-in overflow-y-auto rounded-xl border border-line-strong bg-elevated p-1.5 shadow-pop"
        >
          {matches.length === 0 && <div className="px-3 py-6 text-center text-[13px] text-faint">No blocks match “{slash.query}”</div>}
          {matches.map((item, i) => (
            <button
              key={item.key}
              role="option"
              aria-selected={i === index}
              onMouseEnter={() => setIndex(i)}
              onMouseDown={(e) => { e.preventDefault(); runItem(item); }}
              className={cn('flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left', i === index ? 'bg-accent/12 text-fg' : 'text-muted')}
            >
              <span className="grid h-8 w-8 flex-none place-items-center rounded-lg border border-line bg-fg/[0.03]">{item.icon}</span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-fg">{item.label}</span>
                <span className="block truncate text-[11.5px] text-faint">{item.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {sel && (
        <div
          style={{ top: sel.top, left: sel.left }}
          className="fixed z-50 flex animate-pop-in items-center gap-0.5 rounded-xl border border-line-strong bg-elevated p-1 shadow-pop"
          onMouseDown={(e) => e.preventDefault()}
        >
          <button
            className="flex h-7 items-center gap-1.5 rounded-lg bg-accent/15 px-2.5 text-[12px] font-semibold text-accent hover:bg-accent/25"
            onClick={() => { onAskAI(`Improve the writing of this text:\n\n${sel.text}`); setSel(null); }}
          >
            <Sparkles size={13} /> Improve
          </button>
          <button className="h-7 rounded-lg px-2 text-[12px] text-muted hover:bg-fg/[0.07] hover:text-fg" onClick={() => { onAskAI(`Summarize this into bullet points:\n\n${sel.text}`); setSel(null); }}>Summarize</button>
          <span className="mx-1 h-4 w-px bg-line-strong" />
          <FmtButton active={editor.isActive('bold')} label="Bold" onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={14} /></FmtButton>
          <FmtButton active={editor.isActive('italic')} label="Italic" onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={14} /></FmtButton>
          <FmtButton active={editor.isActive('strike')} label="Strikethrough" onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={14} /></FmtButton>
          <FmtButton active={editor.isActive('code')} label="Inline code" onClick={() => editor.chain().focus().toggleCode().run()}><Code size={14} /></FmtButton>
        </div>
      )}
    </div>
  );
}

function FmtButton({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn('grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-fg/[0.07] hover:text-fg', active && 'bg-accent/15 text-accent')}
    >
      {children}
    </button>
  );
}
