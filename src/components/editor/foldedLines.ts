import { Extension } from '@tiptap/core';
import type { EditorState } from '@tiptap/pm/state';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export const lineText = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 200);
const key = new PluginKey<DecorationSet>('foldedLines');

/** Marks every line that already has a task. The marks are worked out from the tasks, so nothing extra is saved in the page. */
export const foldedLines = (stateOf: (text: string) => 'open' | 'done' | null) => {
  const draw = (state: EditorState) => {
    const marks: Decoration[] = [];
    state.doc.descendants((node, pos) => {
      if (!node.isTextblock) return true;
      const st = node.content.size ? stateOf(lineText(node.textContent)) : null;
      if (st) marks.push(Decoration.node(pos, pos + node.nodeSize, { class: `line-folded${st === 'done' ? ' line-done' : ''}` }));
      return false;
    });
    return DecorationSet.create(state.doc, marks);
  };
  return Extension.create({
    name: 'foldedLines',
    addProseMirrorPlugins: () => [new Plugin<DecorationSet>({
      key,
      state: { init: (_, s) => draw(s), apply: (tr, old, _o, s) => (tr.docChanged || tr.getMeta(key) ? draw(s) : old) },
      props: { decorations: (s) => key.getState(s) },
    })],
  });
};
export const redrawFolds = key;
