import React, { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2 } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity } from '../../lib/adminUtils';
import { CultureArticle, GlossaryTerm, InlineGlossaryHint } from '../../types/heritage';

export const AdminCultureView: React.FC = () => {
  const { profile } = useAuth();
  const { allChapters, glossary, refreshData } = useData();
  const { showToast, confirm } = useToast();

  const [subTab, setSubTab] = useState<'chapters' | 'glossary'>('chapters');

  // Chapter Editor State
  const [editingChapter, setEditingChapter] = useState<CultureArticle | null>(null);
  const [savingChapter, setSavingChapter] = useState(false);

  // Glossary Editor State
  const [editingTerm, setEditingTerm] = useState<GlossaryTerm | null>(null);
  const [savingTerm, setSavingTerm] = useState(false);

  const openNewChapter = () => {
    const nextOrder = allChapters.length + 1;
    setEditingChapter({
      id: `art-${Date.now()}`,
      slug: '',
      chapterNumber: String(nextOrder).padStart(2, '0'),
      order: nextOrder,
      title: '',
      subtitle: '',
      category: 'Living Heritage',
      readTime: '4 min read',
      heroImage: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg',
      heroCaption: '',
      heroAlt: '',
      summary: '',
      paragraphs: [''],
      pullQuote: { text: '', attribution: '' },
      didYouKnow: { title: 'Did You Know?', fact: '' },
      inlineTerms: [],
      relatedProductIds: [],
      verificationNote: '[verify with Maranao cultural bearers]',
      published: true,
    });
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChapter) return;
    if (!editingChapter.title.trim() || !editingChapter.slug.trim()) {
      showToast('Title and slug are required.', 'error');
      return;
    }
    setSavingChapter(true);
    try {
      const cleanSlug = editingChapter.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      const payload: CultureArticle = {
        ...editingChapter,
        slug: cleanSlug,
        heroAlt: editingChapter.heroCaption || editingChapter.heroAlt || editingChapter.title,
        paragraphs: editingChapter.paragraphs.filter((p) => p.trim().length > 0),
      };
      await setDoc(doc(db, 'chapters', payload.id), payload);
      await logAdminActivity(profile?.email || 'admin', 'Saved Culture Chapter', payload.title);
      await refreshData();
      setEditingChapter(null);
      showToast('Culture chapter saved to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save chapter.', 'error');
    } finally {
      setSavingChapter(false);
    }
  };

  const handleDeleteChapter = async (chapter: CultureArticle) => {
    const ok = await confirm({
      title: 'Delete Chapter?',
      message: `Remove "${chapter.title}" permanently from Firestore?`,
      confirmLabel: 'Delete Chapter',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'chapters', chapter.id));
      await logAdminActivity(profile?.email || 'admin', 'Deleted Culture Chapter', chapter.title);
      await refreshData();
      showToast('Chapter deleted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const moveParagraph = (idx: number, dir: -1 | 1) => {
    if (!editingChapter) return;
    const target = idx + dir;
    if (target < 0 || target >= editingChapter.paragraphs.length) return;
    const arr = [...editingChapter.paragraphs];
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setEditingChapter({ ...editingChapter, paragraphs: arr });
  };

  const addInlineTerm = () => {
    if (!editingChapter) return;
    const next: InlineGlossaryHint = { term: '', pronunciation: '', meaning: '' };
    setEditingChapter({
      ...editingChapter,
      inlineTerms: [...editingChapter.inlineTerms, next],
    });
  };

  const handleSaveTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTerm || !editingTerm.term.trim()) return;
    setSavingTerm(true);
    try {
      await setDoc(doc(db, 'glossary', editingTerm.id), editingTerm);
      await logAdminActivity(profile?.email || 'admin', 'Saved Glossary Term', editingTerm.term);
      await refreshData();
      setEditingTerm(null);
      showToast('Glossary term saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save term.', 'error');
    } finally {
      setSavingTerm(false);
    }
  };

  const handleDeleteTerm = async (term: GlossaryTerm) => {
    const ok = await confirm({
      title: 'Delete Glossary Term?',
      message: `Remove "${term.term}" from the glossary?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'glossary', term.id));
      await logAdminActivity(profile?.email || 'admin', 'Deleted Glossary Term', term.term);
      await refreshData();
      showToast('Glossary term deleted.', 'success');
    } catch {
      showToast('Failed to delete glossary term.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('chapters')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              subTab === 'chapters'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Culture Chapters ({allChapters.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('glossary')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              subTab === 'glossary'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Maranao Glossary ({glossary.length})
          </button>
        </div>

        {subTab === 'chapters' ? (
          <button
            type="button"
            onClick={openNewChapter}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" />
            <span>New Chapter</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              setEditingTerm({
                id: `g-${Date.now()}`,
                term: '',
                pronunciation: '',
                category: 'Art & Textiles',
                definition: '',
                culturalContext: '',
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" />
            <span>New Glossary Term</span>
          </button>
        )}
      </div>

      {/* Chapters List or Form */}
      {subTab === 'chapters' && !editingChapter && (
        <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#D4A437]/30 text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A437]/20">
              {allChapters.map((ch) => (
                <tr key={ch.id} className="hover:bg-[#8B0F1F]/5">
                  <td className="py-3 px-4 tabular-nums font-semibold">{ch.order ?? ch.chapterNumber}</td>
                  <td className="py-3 px-4">
                    <p className="font-semibold">{ch.title}</p>
                    <p className="text-[11px] opacity-75">/{ch.slug}</p>
                  </td>
                  <td className="py-3 px-4">{ch.category}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`font-semibold ${
                        ch.published !== false
                          ? 'text-[#1E7F74] dark:text-[#F2C96B]'
                          : 'text-[#8B0F1F]'
                      }`}
                    >
                      {ch.published !== false ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditingChapter(ch)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D4A437]/50 hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(ch)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'chapters' && editingChapter && (
        <form
          onSubmit={handleSaveChapter}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-3">
            <h2 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
              {editingChapter.title || 'New Culture Chapter'}
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={editingChapter.published !== false}
                onChange={(e) =>
                  setEditingChapter({ ...editingChapter, published: e.target.checked })
                }
              />
              <span>Published</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                required
                value={editingChapter.title}
                onChange={(e) => setEditingChapter({ ...editingChapter, title: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Slug</label>
              <input
                required
                value={editingChapter.slug}
                onChange={(e) => setEditingChapter({ ...editingChapter, slug: e.target.value })}
                placeholder="history-origins"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Order</label>
              <input
                type="number"
                value={editingChapter.order ?? 1}
                onChange={(e) =>
                  setEditingChapter({
                    ...editingChapter,
                    order: Number(e.target.value),
                    chapterNumber: String(e.target.value).padStart(2, '0'),
                  })
                }
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Subtitle</label>
              <input
                value={editingChapter.subtitle}
                onChange={(e) => setEditingChapter({ ...editingChapter, subtitle: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input
                value={editingChapter.category}
                onChange={(e) => setEditingChapter({ ...editingChapter, category: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Read Time</label>
              <input
                value={editingChapter.readTime}
                onChange={(e) => setEditingChapter({ ...editingChapter, readTime: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Hero Image URL</label>
              <input
                required
                value={editingChapter.heroImage}
                onChange={(e) => setEditingChapter({ ...editingChapter, heroImage: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Caption / Alt Description</label>
              <input
                value={editingChapter.heroCaption || editingChapter.heroAlt}
                onChange={(e) =>
                  setEditingChapter({
                    ...editingChapter,
                    heroCaption: e.target.value,
                    heroAlt: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Summary</label>
            <textarea
              rows={2}
              value={editingChapter.summary}
              onChange={(e) => setEditingChapter({ ...editingChapter, summary: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>

          {/* Body Paragraphs with Add/Remove/Reorder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Body Paragraphs</span>
              <button
                type="button"
                onClick={() =>
                  setEditingChapter({
                    ...editingChapter,
                    paragraphs: [...editingChapter.paragraphs, ''],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Paragraph
              </button>
            </div>
            {editingChapter.paragraphs.map((para, idx) => (
              <div key={idx} className="flex gap-2 items-start">
                <textarea
                  rows={3}
                  value={para}
                  onChange={(e) => {
                    const next = [...editingChapter.paragraphs];
                    next[idx] = e.target.value;
                    setEditingChapter({ ...editingChapter, paragraphs: next });
                  }}
                  className="flex-1 px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                />
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => moveParagraph(idx, -1)}
                    aria-label="Move paragraph up"
                    className="p-1.5 rounded border border-[#D4A437]/40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveParagraph(idx, 1)}
                    aria-label="Move paragraph down"
                    className="p-1.5 rounded border border-[#D4A437]/40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingChapter({
                        ...editingChapter,
                        paragraphs: editingChapter.paragraphs.filter((_, i) => i !== idx),
                      })
                    }
                    aria-label="Remove paragraph"
                    className="p-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pull Quote & Did You Know */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium">Pull Quote</label>
              <input
                value={editingChapter.pullQuote.text}
                onChange={(e) =>
                  setEditingChapter({
                    ...editingChapter,
                    pullQuote: { ...editingChapter.pullQuote, text: e.target.value },
                  })
                }
                placeholder="Quote text"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
              <input
                value={editingChapter.pullQuote.attribution}
                onChange={(e) =>
                  setEditingChapter({
                    ...editingChapter,
                    pullQuote: { ...editingChapter.pullQuote, attribution: e.target.value },
                  })
                }
                placeholder="Attribution"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-medium">&ldquo;Did You Know?&rdquo; Fact</label>
              <textarea
                rows={3}
                value={editingChapter.didYouKnow.fact}
                onChange={(e) =>
                  setEditingChapter({
                    ...editingChapter,
                    didYouKnow: { title: 'Did You Know?', fact: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          {/* Inline Glossary Terms */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Glossary Terms in Chapter</span>
              <button
                type="button"
                onClick={addInlineTerm}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Term
              </button>
            </div>
            {editingChapter.inlineTerms.map((term, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  value={term.term}
                  onChange={(e) => {
                    const next = [...editingChapter.inlineTerms];
                    next[idx] = { ...next[idx], term: e.target.value };
                    setEditingChapter({ ...editingChapter, inlineTerms: next });
                  }}
                  placeholder="Term"
                  className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-xs"
                />
                <input
                  value={term.pronunciation}
                  onChange={(e) => {
                    const next = [...editingChapter.inlineTerms];
                    next[idx] = { ...next[idx], pronunciation: e.target.value };
                    setEditingChapter({ ...editingChapter, inlineTerms: next });
                  }}
                  placeholder="Pronunciation"
                  className="sm:col-span-3 px-2.5 py-1.5 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-xs"
                />
                <input
                  value={term.meaning}
                  onChange={(e) => {
                    const next = [...editingChapter.inlineTerms];
                    next[idx] = { ...next[idx], meaning: e.target.value };
                    setEditingChapter({ ...editingChapter, inlineTerms: next });
                  }}
                  placeholder="Meaning"
                  className="sm:col-span-5 px-2.5 py-1.5 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setEditingChapter({
                      ...editingChapter,
                      inlineTerms: editingChapter.inlineTerms.filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 p-1.5 text-[#8B0F1F] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Cultural Verification Note</label>
            <input
              value={editingChapter.verificationNote}
              onChange={(e) =>
                setEditingChapter({ ...editingChapter, verificationNote: e.target.value })
              }
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingChapter(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingChapter}
              className="px-5 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              {savingChapter ? 'Saving...' : 'Save Chapter'}
            </button>
          </div>
        </form>
      )}

      {/* Glossary Management */}
      {subTab === 'glossary' && editingTerm && (
        <form
          onSubmit={handleSaveTerm}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
        >
          <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
            {editingTerm.term || 'New Glossary Term'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              value={editingTerm.term}
              onChange={(e) => setEditingTerm({ ...editingTerm, term: e.target.value })}
              placeholder="Maranao Term"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              required
              value={editingTerm.pronunciation}
              onChange={(e) => setEditingTerm({ ...editingTerm, pronunciation: e.target.value })}
              placeholder="Pronunciation (e.g. OH-keer)"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <select
              value={editingTerm.category}
              onChange={(e) =>
                setEditingTerm({
                  ...editingTerm,
                  category: e.target.value as GlossaryTerm['category'],
                })
              }
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            >
              <option value="Royalty & Society">Royalty &amp; Society</option>
              <option value="Art & Textiles">Art &amp; Textiles</option>
              <option value="Architecture & Music">Architecture &amp; Music</option>
              <option value="Faith & Values">Faith &amp; Values</option>
              <option value="Culinary & Life">Culinary &amp; Life</option>
            </select>
          </div>
          <input
            required
            value={editingTerm.definition}
            onChange={(e) => setEditingTerm({ ...editingTerm, definition: e.target.value })}
            placeholder="Definition"
            className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
          <textarea
            rows={2}
            value={editingTerm.culturalContext}
            onChange={(e) => setEditingTerm({ ...editingTerm, culturalContext: e.target.value })}
            placeholder="Cultural context"
            className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingTerm(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTerm}
              className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
            >
              {savingTerm ? 'Saving...' : 'Save Term'}
            </button>
          </div>
        </form>
      )}

      {subTab === 'glossary' && !editingTerm && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {glossary.map((g) => (
            <div
              key={g.id}
              className="p-4 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                  {g.category} · {g.pronunciation}
                </p>
                <h3 className="font-display text-lg font-semibold">{g.term}</h3>
                <p className="text-xs mt-1">{g.definition}</p>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#D4A437]/20">
                <button
                  type="button"
                  onClick={() => setEditingTerm(g)}
                  className="text-xs px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTerm(g)}
                  className="text-xs px-2.5 py-1 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
