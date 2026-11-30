import React, { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity } from '../../lib/adminUtils';
import { DocumentarySlot, GalleryItem, VoiceStory } from '../../types/heritage';

export const AdminGalleryView: React.FC = () => {
  const { profile } = useAuth();
  const { gallery, voices, documentaries, refreshData } = useData();
  const { showToast, confirm } = useToast();

  const [tab, setTab] = useState<'gallery' | 'voices' | 'docs'>('gallery');
  const [editGallery, setEditGallery] = useState<GalleryItem | null>(null);
  const [editVoice, setEditVoice] = useState<VoiceStory | null>(null);
  const [editDocSlot, setEditDocSlot] = useState<DocumentarySlot | null>(null);

  const saveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editGallery) return;
    try {
      await setDoc(doc(db, 'gallery', editGallery.id), {
        ...editGallery,
        alt: editGallery.alt || editGallery.title,
      });
      await logAdminActivity(profile?.email || 'admin', 'Saved Gallery Plate', editGallery.title);
      await refreshData();
      setEditGallery(null);
      showToast('Gallery item saved.', 'success');
    } catch {
      showToast('Failed to save gallery item.', 'error');
    }
  };

  const deleteGallery = async (item: GalleryItem) => {
    const ok = await confirm({
      title: 'Delete Gallery Item?',
      message: `Remove "${item.title}"?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteDoc(doc(db, 'gallery', item.id));
    await logAdminActivity(profile?.email || 'admin', 'Deleted Gallery Plate', item.title);
    await refreshData();
    showToast('Gallery item deleted.', 'success');
  };

  const saveVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVoice) return;
    try {
      await setDoc(doc(db, 'voices', editVoice.id), editVoice);
      await logAdminActivity(profile?.email || 'admin', 'Saved Voice of Lanao', editVoice.name);
      await refreshData();
      setEditVoice(null);
      showToast('Voice interview saved.', 'success');
    } catch {
      showToast('Failed to save voice interview.', 'error');
    }
  };

  const deleteVoice = async (voice: VoiceStory) => {
    const ok = await confirm({
      title: 'Delete Voice Interview?',
      message: `Remove "${voice.name}"?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteDoc(doc(db, 'voices', voice.id));
    await refreshData();
    showToast('Voice removed.', 'success');
  };

  const saveDocSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDocSlot) return;
    try {
      await setDoc(doc(db, 'documentaries', editDocSlot.id), editDocSlot);
      await logAdminActivity(profile?.email || 'admin', 'Saved Documentary Slot', editDocSlot.title);
      await refreshData();
      setEditDocSlot(null);
      showToast('Documentary slot saved.', 'success');
    } catch {
      showToast('Failed to save documentary slot.', 'error');
    }
  };

  const deleteDocSlot = async (slot: DocumentarySlot) => {
    const ok = await confirm({
      title: 'Delete Documentary Slot?',
      message: `Remove "${slot.title}"?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteDoc(doc(db, 'documentaries', slot.id));
    await refreshData();
    showToast('Documentary slot deleted.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('gallery')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'gallery'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Gallery Plates ({gallery.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('voices')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'voices'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Voices of Lanao ({voices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('docs')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'docs'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Documentary Slots ({documentaries.length})
          </button>
        </div>

        {tab === 'gallery' && (
          <button
            type="button"
            onClick={() =>
              setEditGallery({
                id: `gal-${Date.now()}`,
                title: '',
                category: 'Clothing',
                image: '',
                alt: '',
                caption: '',
                provenance: 'Lanao del Sur Archive',
                featured: false,
                order: gallery.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" /> Add Gallery Item
          </button>
        )}
        {tab === 'voices' && (
          <button
            type="button"
            onClick={() =>
              setEditVoice({
                id: `voice-${Date.now()}`,
                name: '',
                role: '',
                community: 'Lanao del Sur',
                quote: '',
                excerpt: '',
                order: voices.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" /> Add Voice Card
          </button>
        )}
        {tab === 'docs' && (
          <button
            type="button"
            onClick={() =>
              setEditDocSlot({
                id: `doc-${Date.now()}`,
                title: '',
                duration: '15 min film',
                topic: '',
                slug: 'living-culture-today',
                embedUrl: '',
                order: documentaries.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" /> Add Documentary Slot
          </button>
        )}
      </div>

      {/* Gallery CRUD */}
      {tab === 'gallery' && editGallery && (
        <form
          onSubmit={saveGallery}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
        >
          <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
            {editGallery.title || 'New Gallery Item'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              value={editGallery.title}
              onChange={(e) => setEditGallery({ ...editGallery, title: e.target.value })}
              placeholder="Title"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <select
              value={editGallery.category}
              onChange={(e) =>
                setEditGallery({
                  ...editGallery,
                  category: e.target.value as GalleryItem['category'],
                })
              }
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            >
              <option value="Clothing">Clothing</option>
              <option value="Okir">Okir</option>
              <option value="Architecture">Architecture</option>
              <option value="People">People</option>
              <option value="Events">Events</option>
            </select>
            <input
              type="number"
              value={editGallery.order ?? 1}
              onChange={(e) => setEditGallery({ ...editGallery, order: Number(e.target.value) })}
              placeholder="Order"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              value={editGallery.image || ''}
              onChange={(e) => setEditGallery({ ...editGallery, image: e.target.value })}
              placeholder="Image URL"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              value={editGallery.provenance}
              onChange={(e) => setEditGallery({ ...editGallery, provenance: e.target.value })}
              placeholder="Provenance"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <textarea
            rows={2}
            required
            value={editGallery.caption}
            onChange={(e) => setEditGallery({ ...editGallery, caption: e.target.value })}
            placeholder="Cultural caption"
            className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={!!editGallery.featured}
              onChange={(e) => setEditGallery({ ...editGallery, featured: e.target.checked })}
            />
            <span>Featured</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditGallery(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
            >
              Save Gallery Item
            </button>
          </div>
        </form>
      )}

      {tab === 'gallery' && !editGallery && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {gallery.map((g) => (
            <div
              key={g.id}
              className="p-4 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                  {g.category} · Order {g.order ?? '-'} {g.featured ? '· Featured' : ''}
                </p>
                <h3 className="font-display text-base font-semibold mt-0.5">{g.title}</h3>
                <p className="text-xs mt-1 opacity-80 line-clamp-2">{g.caption}</p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditGallery(g)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/45 text-xs cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteGallery(g)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#8B0F1F]/40 text-xs text-[#8B0F1F] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Voices CRUD */}
      {tab === 'voices' && editVoice && (
        <form
          onSubmit={saveVoice}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              value={editVoice.name}
              onChange={(e) => setEditVoice({ ...editVoice, name: e.target.value })}
              placeholder="Artisan / Elder Name"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              required
              value={editVoice.role}
              onChange={(e) => setEditVoice({ ...editVoice, role: e.target.value })}
              placeholder="Role / Craft"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              required
              value={editVoice.community}
              onChange={(e) => setEditVoice({ ...editVoice, community: e.target.value })}
              placeholder="Town / Community"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <input
            required
            value={editVoice.quote}
            onChange={(e) => setEditVoice({ ...editVoice, quote: e.target.value })}
            placeholder="Featured quote"
            className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
          <textarea
            rows={2}
            required
            value={editVoice.excerpt}
            onChange={(e) => setEditVoice({ ...editVoice, excerpt: e.target.value })}
            placeholder="Short biography / interview excerpt"
            className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditVoice(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
            >
              Save Voice Card
            </button>
          </div>
        </form>
      )}

      {tab === 'voices' && !editVoice && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {voices.map((v) => (
            <div
              key={v.id}
              className="p-5 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] space-y-2"
            >
              <p className="text-xs text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                {v.community} · {v.role}
              </p>
              <h3 className="font-display text-lg font-semibold">{v.name}</h3>
              <p className="text-xs italic opacity-85">&ldquo;{v.quote}&rdquo;</p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditVoice(v)}
                  className="text-xs px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteVoice(v)}
                  className="text-xs px-2.5 py-1 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Documentary Slots CRUD */}
      {tab === 'docs' && editDocSlot && (
        <form
          onSubmit={saveDocSlot}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              value={editDocSlot.title}
              onChange={(e) => setEditDocSlot({ ...editDocSlot, title: e.target.value })}
              placeholder="Documentary Title"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              required
              value={editDocSlot.duration}
              onChange={(e) => setEditDocSlot({ ...editDocSlot, duration: e.target.value })}
              placeholder="Duration (e.g. 14 min film)"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              value={editDocSlot.embedUrl || ''}
              onChange={(e) => setEditDocSlot({ ...editDocSlot, embedUrl: e.target.value })}
              placeholder="YouTube / Vimeo Embed URL (optional)"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              value={editDocSlot.slug}
              onChange={(e) => setEditDocSlot({ ...editDocSlot, slug: e.target.value })}
              placeholder="Culture Chapter Slug"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <textarea
            rows={2}
            required
            value={editDocSlot.topic}
            onChange={(e) => setEditDocSlot({ ...editDocSlot, topic: e.target.value })}
            placeholder="Topic description"
            className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditDocSlot(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
            >
              Save Documentary Slot
            </button>
          </div>
        </form>
      )}

      {tab === 'docs' && !editDocSlot && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {documentaries.map((d) => (
            <div
              key={d.id}
              className="p-5 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">{d.duration}</p>
                <h3 className="font-display text-lg font-semibold mt-0.5">{d.title}</h3>
                <p className="text-xs mt-1 opacity-80">{d.topic}</p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditDocSlot(d)}
                  className="text-xs px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteDocSlot(d)}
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
