'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Highlighter, StickyNote, Trash2, X, BookmarkPlus, CheckCircle2 } from 'lucide-react';
import { auth } from '@/lib/firebase-client';
import { VocabCard } from '@/types/exam';

export type HighlightColor = 'yellow' | 'pink' | 'mint';

export interface TextHighlight {
  id: string;
  blockId: string;
  startOffset: number;
  endOffset: number;
  text: string;
  color: HighlightColor;
  note?: string;
}

interface PendingSelectionRange {
  blockId: string;
  startOffset: number;
  endOffset: number;
  text: string;
}

interface SelectionPopoverState {
  ranges: PendingSelectionRange[];
  x: number;
  y: number;
}

interface ActiveMarkPopoverState {
  highlightId: string;
  x: number;
  y: number;
  editingNote: boolean;
}

interface HighlightContextValue {
  highlights: TextHighlight[];
  addHighlights: (ranges: PendingSelectionRange[], color: HighlightColor, openNoteEditor?: boolean, anchor?: { x: number; y: number }) => void;
  updateHighlightColor: (id: string, color: HighlightColor) => void;
  updateHighlightNote: (id: string, note: string) => void;
  removeHighlight: (id: string) => void;
  clearAllHighlights: () => void;
  openMarkPopover: (id: string, rect: DOMRect, editNote?: boolean) => void;
  openSelectionPopover: (state: SelectionPopoverState | null) => void;
}

const HighlightContext = createContext<HighlightContextValue | null>(null);

export function useHighlights() {
  const ctx = useContext(HighlightContext);
  if (!ctx) {
    throw new Error('useHighlights must be used inside HighlightProvider');
  }
  return ctx;
}

const COLOR_OPTIONS: { id: HighlightColor; label: string; dotClass: string; markClass: string }[] = [
  { id: 'yellow', label: 'Vàng', dotClass: 'bg-[#FEF08A] ring-amber-400', markClass: 'hl-mark hl-yellow' },
  { id: 'pink', label: 'Hồng', dotClass: 'bg-[#FBCFE8] ring-pink-400', markClass: 'hl-mark hl-pink' },
  { id: 'mint', label: 'Xanh lá', dotClass: 'bg-[#BBF7D0] ring-emerald-400', markClass: 'hl-mark hl-mint' },
];

function getColorClass(color: HighlightColor): string {
  return COLOR_OPTIONS.find((c) => c.id === color)?.markClass || 'hl-mark hl-yellow';
}

function clampPopoverPosition(x: number, y: number, width = 220): { left: number; top: number } {
  if (typeof window === 'undefined') return { left: x, top: y };
  const pad = 12;
  const left = Math.max(pad, Math.min(window.innerWidth - width - pad, x - width / 2));
  const top = y < 80 ? y + 28 : y - 48;
  return { left, top: Math.max(pad, Math.min(window.innerHeight - 160, top)) };
}

function computeOffsetInBlock(blockEl: HTMLElement, targetNode: Node, targetOffset: number): number {
  const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      let cur: Node | null = node.parentNode;
      while (cur && cur !== blockEl) {
        if (cur instanceof HTMLElement && cur.dataset.hlIgnore === 'true') {
          return NodeFilter.FILTER_REJECT;
        }
        cur = cur.parentNode;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let total = 0;
  let current: Node | null = walker.nextNode();
  while (current) {
    if (current === targetNode) {
      return total + targetOffset;
    }
    total += current.textContent?.length ?? 0;
    current = walker.nextNode();
  }

  // Fallback when targetNode is an element node inside blockEl
  if (targetNode.nodeType === Node.ELEMENT_NODE) {
    const r = document.createRange();
    r.selectNodeContents(blockEl);
    try {
      r.setEnd(targetNode, targetOffset);
      const clone = r.cloneContents();
      clone.querySelectorAll('[data-hl-ignore="true"]').forEach((el) => el.remove());
      return clone.textContent?.length ?? total;
    } catch {
      return total;
    }
  }
  return total;
}

function getBlockPlainLength(blockEl: HTMLElement): number {
  const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      let cur: Node | null = node.parentNode;
      while (cur && cur !== blockEl) {
        if (cur instanceof HTMLElement && cur.dataset.hlIgnore === 'true') {
          return NodeFilter.FILTER_REJECT;
        }
        cur = cur.parentNode;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let total = 0;
  let node: Node | null = walker.nextNode();
  while (node) {
    total += node.textContent?.length ?? 0;
    node = walker.nextNode();
  }
  return total;
}

function getBlockPlainSlice(blockEl: HTMLElement, start: number, end: number): string {
  const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      let cur: Node | null = node.parentNode;
      while (cur && cur !== blockEl) {
        if (cur instanceof HTMLElement && cur.dataset.hlIgnore === 'true') {
          return NodeFilter.FILTER_REJECT;
        }
        cur = cur.parentNode;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let text = '';
  let node: Node | null = walker.nextNode();
  while (node) {
    text += node.textContent ?? '';
    node = walker.nextNode();
  }
  return text.slice(start, end);
}

export function HighlightProvider({
  examSlug,
  examTitle = 'Đề luyện LexiPeak',
  allowSrsSave = true,
  children,
}: {
  examSlug: string;
  examTitle?: string;
  allowSrsSave?: boolean;
  children: React.ReactNode;
}) {
  const storageKey = `lexipeak_highlights_${examSlug}`;
  const [highlights, setHighlights] = useState<TextHighlight[]>([]);
  const [selPopover, setSelPopover] = useState<SelectionPopoverState | null>(null);
  const [markPopover, setMarkPopover] = useState<ActiveMarkPopoverState | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [srsComposer, setSrsComposer] = useState<{
    word: string;
    context: string;
    meaningVi: string;
    x: number;
    y: number;
    saving: boolean;
  } | null>(null);
  const [srsSavedToast, setSrsSavedToast] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHighlights(parsed);
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, [storageKey]);

  const persist = useCallback(
    (next: TextHighlight[]) => {
      setHighlights(next);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
      }
    },
    [storageKey]
  );

  // Close popovers when clicking outside
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('[data-hl-id]')) return;
      setSelPopover(null);
      setMarkPopover(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelPopover(null);
        setMarkPopover(null);
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const addHighlights = useCallback(
    (
      ranges: PendingSelectionRange[],
      color: HighlightColor,
      openNoteEditor = false,
      anchor?: { x: number; y: number }
    ) => {
      if (ranges.length === 0) return;
      const now = Date.now();
      const created: TextHighlight[] = ranges.map((r, i) => ({
        id: `hl-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        blockId: r.blockId,
        startOffset: r.startOffset,
        endOffset: r.endOffset,
        text: r.text,
        color,
      }));

      // Remove exact overlaps within the same block to keep intervals tidy
      const filteredExisting = highlights.filter((existing) => {
        return !created.some(
          (n) =>
            n.blockId === existing.blockId &&
            Math.max(n.startOffset, existing.startOffset) < Math.min(n.endOffset, existing.endOffset)
        );
      });
      persist([...filteredExisting, ...created]);
      setSelPopover(null);
      window.getSelection()?.removeAllRanges();

      if (openNoteEditor && created[0]) {
        setNoteDraft('');
        setMarkPopover({
          highlightId: created[0].id,
          x: anchor?.x ?? window.innerWidth / 2,
          y: anchor?.y ?? window.innerHeight / 3,
          editingNote: true,
        });
      }
    },
    [highlights, persist]
  );

  const updateHighlightColor = useCallback(
    (id: string, color: HighlightColor) => {
      persist(highlights.map((h) => (h.id === id ? { ...h, color } : h)));
    },
    [highlights, persist]
  );

  const updateHighlightNote = useCallback(
    (id: string, note: string) => {
      persist(highlights.map((h) => (h.id === id ? { ...h, note: note.trim() || undefined } : h)));
    },
    [highlights, persist]
  );

  const removeHighlight = useCallback(
    (id: string) => {
      persist(highlights.filter((h) => h.id !== id));
      setMarkPopover(null);
    },
    [highlights, persist]
  );

  const clearAllHighlights = useCallback(() => {
    persist([]);
    setMarkPopover(null);
    setSelPopover(null);
  }, [persist]);

  const openMarkPopover = useCallback(
    (id: string, rect: DOMRect, editNote = false) => {
      const target = highlights.find((h) => h.id === id);
      if (!target) return;
      setSelPopover(null);
      setNoteDraft(target.note || '');
      setMarkPopover({
        highlightId: id,
        x: rect.left + rect.width / 2,
        y: rect.top,
        editingNote: editNote,
      });
    },
    [highlights]
  );

  const openSelectionPopover = useCallback((state: SelectionPopoverState | null) => {
    if (state) {
      setMarkPopover(null);
    }
    setSelPopover(state);
  }, []);

  const activeMark = useMemo(
    () => (markPopover ? highlights.find((h) => h.id === markPopover.highlightId) || null : null),
    [markPopover, highlights]
  );

  const ctxValue = useMemo<HighlightContextValue>(
    () => ({
      highlights,
      addHighlights,
      updateHighlightColor,
      updateHighlightNote,
      removeHighlight,
      clearAllHighlights,
      openMarkPopover,
      openSelectionPopover,
    }),
    [
      highlights,
      addHighlights,
      updateHighlightColor,
      updateHighlightNote,
      removeHighlight,
      clearAllHighlights,
      openMarkPopover,
      openSelectionPopover,
    ]
  );

  const handleSaveCustomSrs = async () => {
    if (!srsComposer || !srsComposer.word.trim()) return;
    setSrsComposer((prev) => (prev ? { ...prev, saving: true } : null));
    const localCard: VocabCard = {
      cardId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      word: srsComposer.word.trim(),
      phonetic: '',
      partOfSpeech: srsComposer.word.trim().includes(' ') ? 'phrase' : 'vocab',
      level: 'C2',
      access: 'free',
      isPublic: false,
      meaningVi: srsComposer.meaningVi.trim() || 'Từ vựng lưu từ đề thi',
      definitionEn: `Saved from ${examTitle}`,
      exampleEn: srsComposer.context || srsComposer.word.trim(),
      exampleVi: srsComposer.meaningVi.trim() || '',
      collocations: [],
      synonyms: [],
      topic: examTitle,
    };

    try {
      const existingRaw = window.localStorage.getItem('lexipeak_custom_vocab');
      const existing: VocabCard[] = existingRaw ? JSON.parse(existingRaw) : [];
      window.localStorage.setItem(
        'lexipeak_custom_vocab',
        JSON.stringify([localCard, ...existing.filter((c) => c.word.toLowerCase() !== localCard.word.toLowerCase())].slice(0, 150))
      );
    } catch {}

    try {
      const token = await auth.currentUser?.getIdToken();
      if (token) {
        await fetch('/api/vocab/custom', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            word: localCard.word,
            meaningVi: localCard.meaningVi,
            exampleEn: localCard.exampleEn,
            examTitle,
          }),
        });
      }
    } catch {}

    const savedWord = localCard.word;
    setSrsComposer(null);
    setSrsSavedToast(`Đã lưu “${savedWord}” vào Kho Từ Vựng SRS`);
    setTimeout(() => setSrsSavedToast(null), 3500);
  };

  const selPos = selPopover ? clampPopoverPosition(selPopover.x, selPopover.y, allowSrsSave ? 320 : 240) : null;
  const markPos = markPopover
    ? clampPopoverPosition(markPopover.x, markPopover.y, markPopover.editingNote ? 276 : 248)
    : null;
  const srsPos = srsComposer ? clampPopoverPosition(srsComposer.x, srsComposer.y, 296) : null;

  return (
    <HighlightContext.Provider value={ctxValue}>
      {children}

      {/* Floating Selection Popover: [Highlight (3 colors) | Note | + Lưu SRS] */}
      {selPopover && selPos && (
        <div
          ref={popoverRef}
          data-hl-ignore="true"
          style={{ left: selPos.left, top: selPos.top }}
          className="fixed z-50 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-xl ring-1 ring-black/5"
        >
          <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-bold text-slate-600">
            <Highlighter className="h-3.5 w-3.5 text-indigo-600" />
          </span>
          <div className="flex items-center gap-1 border-r border-slate-200 pr-2">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                id={`hl-apply-${c.id}`}
                title={`Tô sáng màu ${c.label}`}
                aria-label={`Tô sáng màu ${c.label}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addHighlights(selPopover.ranges, c.id, false)}
                className={`h-5 w-5 rounded-full ring-1 transition hover:scale-110 ${c.dotClass}`}
              />
            ))}
          </div>
          <button
            type="button"
            id="hl-add-note-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              addHighlights(selPopover.ranges, 'yellow', true, {
                x: selPopover.x,
                y: selPopover.y,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50"
          >
            <StickyNote className="h-3.5 w-3.5" />
            Note
          </button>
          {allowSrsSave && (
            <button
              type="button"
              id="hl-save-srs-open-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const phrase = selPopover.ranges.map((r) => r.text).join(' ').trim();
                setSrsComposer({
                  word: phrase.slice(0, 80),
                  context: phrase,
                  meaningVi: '',
                  x: selPopover.x,
                  y: selPopover.y,
                  saving: false,
                });
                setSelPopover(null);
                window.getSelection()?.removeAllRanges();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-100"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-emerald-600" />
              + Lưu SRS
            </button>
          )}
        </div>
      )}

      {/* Inline + Lưu SRS Quick Composer Card */}
      {srsComposer && srsPos && (
        <div
          ref={popoverRef}
          data-hl-ignore="true"
          style={{ left: srsPos.left, top: srsPos.top }}
          className="fixed z-50 w-72 rounded-xl border border-emerald-200 bg-white p-3 shadow-2xl ring-1 ring-black/5 space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800">
            <span className="inline-flex items-center gap-1.5">
              <BookmarkPlus className="h-3.5 w-3.5 text-emerald-600" />
              Lưu vào Từ Vựng SRS
            </span>
            <button
              type="button"
              onClick={() => setSrsComposer(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <input
            type="text"
            id="srs-word-input"
            value={srsComposer.word}
            onChange={(e) => setSrsComposer((prev) => (prev ? { ...prev, word: e.target.value } : null))}
            placeholder="Từ / cụm từ tiếng Anh"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
          <input
            type="text"
            id="srs-meaning-input"
            autoFocus
            value={srsComposer.meaningVi}
            onChange={(e) =>
              setSrsComposer((prev) => (prev ? { ...prev, meaningVi: e.target.value } : null))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveCustomSrs();
              }
            }}
            placeholder="Nghĩa tiếng Việt / ghi chú nhanh..."
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setSrsComposer(null)}
              className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="button"
              id="srs-confirm-save-btn"
              disabled={srsComposer.saving}
              onClick={handleSaveCustomSrs}
              className="rounded-md bg-emerald-600 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {srsComposer.saving ? 'Đang lưu...' : 'Lưu SRS'}
            </button>
          </div>
        </div>
      )}

      {srsSavedToast && (
        <div
          id="srs-saved-toast"
          role="status"
          className="fixed bottom-14 right-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{srsSavedToast}</span>
        </div>
      )}

      {/* Existing Highlight Popover: [Đổi màu | Ghi chú | Xóa Highlight] */}
      {markPopover && activeMark && markPos && (
        <div
          ref={popoverRef}
          data-hl-ignore="true"
          style={{ left: markPos.left, top: markPos.top }}
          className="fixed z-50 rounded-xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-black/5"
        >
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 border-r border-slate-200 pr-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`Đổi sang màu ${c.label}`}
                  onClick={() => updateHighlightColor(activeMark.id, c.id)}
                  className={`h-4.5 w-4.5 rounded-full ring-1 transition hover:scale-110 ${c.dotClass} ${
                    activeMark.color === c.id ? 'ring-2 ring-indigo-600 scale-110' : ''
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              id="hl-edit-note-toggle"
              onClick={() => {
                setNoteDraft(activeMark.note || '');
                setMarkPopover((prev) =>
                  prev ? { ...prev, editingNote: !prev.editingNote } : null
                );
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <StickyNote className="h-3.5 w-3.5 text-amber-600" />
              Ghi chú
            </button>
            <button
              type="button"
              id="hl-delete-btn"
              onClick={() => removeHighlight(activeMark.id)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa
            </button>
          </div>

          {markPopover.editingNote && (
            <div className="mt-2 w-64 space-y-1.5 border-t border-slate-100 pt-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span className="truncate max-w-[190px]">“{activeMark.text}”</span>
                <button
                  type="button"
                  onClick={() => setMarkPopover(null)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                autoFocus
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Ghi chú từ khóa / paraphrase..."
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setMarkPopover(null)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  id="hl-save-note-btn"
                  onClick={() => {
                    updateHighlightNote(activeMark.id, noteDraft);
                    setMarkPopover(null);
                  }}
                  className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                >
                  Lưu ghi chú
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </HighlightContext.Provider>
  );
}

export function HighlightablePane({
  className = '',
  style,
  children,
}: {
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const { openSelectionPopover } = useHighlights();
  const paneRef = useRef<HTMLDivElement | null>(null);

  const handleMouseUp = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      return;
    }

    const text = sel.toString().trim();
    if (!text) return;

    const range = sel.getRangeAt(0);
    const commonEl =
      range.commonAncestorContainer instanceof HTMLElement
        ? range.commonAncestorContainer
        : range.commonAncestorContainer.parentElement;

    if (!commonEl || !paneRef.current?.contains(commonEl)) return;
    if (commonEl.closest('input, textarea, select, [data-hl-ignore="true"]')) return;

    const blockEls = Array.from(paneRef.current.querySelectorAll<HTMLElement>('[data-hl-block]'));
    const collected: PendingSelectionRange[] = [];

    for (const blockEl of blockEls) {
      if (!range.intersectsNode(blockEl)) continue;
      const blockId = blockEl.dataset.hlBlock;
      if (!blockId) continue;

      const blockLen = getBlockPlainLength(blockEl);
      if (blockLen <= 0) continue;

      const startOffset =
        range.comparePoint(blockEl, 0) >= 0
          ? 0
          : Math.max(0, Math.min(blockLen, computeOffsetInBlock(blockEl, range.startContainer, range.startOffset)));

      const endOffset = blockEl.contains(range.endContainer)
        ? Math.max(0, Math.min(blockLen, computeOffsetInBlock(blockEl, range.endContainer, range.endOffset)))
        : blockLen;

      if (endOffset > startOffset) {
        const slice = getBlockPlainSlice(blockEl, startOffset, endOffset);
        if (slice.trim().length > 0) {
          collected.push({
            blockId,
            startOffset,
            endOffset,
            text: slice.trim().slice(0, 120),
          });
        }
      }
    }

    if (collected.length === 0) return;

    const rect = range.getBoundingClientRect();
    openSelectionPopover({
      ranges: collected,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  }, [openSelectionPopover]);

  return (
    <div ref={paneRef} onMouseUp={handleMouseUp} style={style} className={className}>
      {children}
    </div>
  );
}

export function HighlightableText({
  blockId,
  text,
  className = '',
  as = 'span',
}: {
  blockId: string;
  text: string;
  className?: string;
  as?: 'span' | 'p' | 'div';
}) {
  const { highlights, openMarkPopover } = useHighlights();
  const blockHighlights = useMemo(() => {
    return highlights
      .filter((h) => h.blockId === blockId && h.startOffset < h.endOffset && h.startOffset < text.length)
      .sort((a, b) => a.startOffset - b.startOffset);
  }, [highlights, blockId, text.length]);

  const content = useMemo(() => {
    if (blockHighlights.length === 0) {
      return text;
    }

    const parts: React.ReactNode[] = [];
    let cursor = 0;

    for (const hl of blockHighlights) {
      const start = Math.max(cursor, hl.startOffset);
      const end = Math.min(text.length, hl.endOffset);
      if (end <= start) continue;

      if (start > cursor) {
        parts.push(<React.Fragment key={`t-${cursor}`}>{text.slice(cursor, start)}</React.Fragment>);
      }

      parts.push(
        <React.Fragment key={hl.id}>
          <mark
            data-hl-id={hl.id}
            onClick={(e) => {
              e.stopPropagation();
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              openMarkPopover(hl.id, rect, false);
            }}
            className={getColorClass(hl.color)}
          >
            {text.slice(start, end)}
          </mark>
          {hl.note && (
            <button
              type="button"
              data-hl-ignore="true"
              data-hl-id={hl.id}
              title={`Ghi chú: ${hl.note}`}
              onClick={(e) => {
                e.stopPropagation();
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                openMarkPopover(hl.id, rect, true);
              }}
              className="ml-0.5 inline-flex h-4 w-4 -translate-y-0.5 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-slate-900 shadow-xs hover:bg-amber-500 align-middle"
              aria-label="Xem ghi chú"
            >
              <StickyNote className="h-2.5 w-2.5" />
            </button>
          )}
        </React.Fragment>
      );

      cursor = end;
    }

    if (cursor < text.length) {
      parts.push(<React.Fragment key={`t-end`}>{text.slice(cursor)}</React.Fragment>);
    }

    return parts;
  }, [text, blockHighlights, openMarkPopover]);

  const Tag = as;
  return (
    <Tag data-hl-block={blockId} className={className}>
      {content}
    </Tag>
  );
}
