import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Calendar, Check, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { db } from '../firebase';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { PageRoute } from '../types/heritage';
import { HeritageImage } from '../components/HeritageImage';
import { OkirHeaderDivider } from '../components/OkirOrnaments';

function safeExternalUrl(url?: string): string {
  if (!url) return '#';
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : '#';
}

export const AboutPage: React.FC<{ onNavigate: (page: PageRoute, slug?: string) => void }> = ({
  onNavigate,
}) => {
  const { settings } = useData();
  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-14 border-b border-[#D4A437]/30">
        <div className="max-w-5xl mx-auto space-y-3">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Our Story &amp; Stewardship</p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#FBF4E4]">About Potre Maamor</h1>
          <p className="font-editorial italic text-xl text-[#F2C96B]">
            Potre (princess) · Maamor (serene, prosperous, blessed)
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
              {settings.aboutStoryTitle}
            </h2>
            <p className="text-base text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
              {settings.aboutStoryBody}
            </p>
            <p className="text-base text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
              So we inverted the usual brand model. Eighty percent of our space is devoted to open-access cultural education—chapters, glossary pronunciations, architectural diagrams, and elder interviews—so visitors encounter the People of Lake Lanao with clarity and dignity before ever viewing a price tag.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('culture')}
                className="px-5 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437]/60 cursor-pointer"
              >
                Explore the Culture Hub
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 rounded-md border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
              >
                Partner With Us
              </button>
            </div>
          </div>
          <div className="lg:col-span-6">
            <HeritageImage
              src="/src/assets/images/hero_royal_regalia_1795964812799.jpg"
              alt="Royal Maranao crimson and gold regalia portrait representing Potre Maamor stewardship"
              fallbackTitle="Potre Maamor Royal Stewardship"
              aspectClass="aspect-[4/3]"
              className="rounded-xl border border-[#D4A437]/40"
            />
          </div>
        </div>

        <OkirHeaderDivider />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Artisan Partnerships',
              body: 'We commission directly with family-owned looms in Lumbayanague and Marantao, brass foundries in Tugaya, and women-led halal apothecaries in Marawi.',
            },
            {
              title: 'Halal & Modest Integrity',
              body: 'Every garment honors Islamic modesty and every attar and botanical soap is 100% alcohol-free and tallow-free—safe for daily prayer and gifting.',
            },
            {
              title: 'Living Cultural Advisory',
              body: 'Our essays carry explicit verification markers inviting Maranao elders, historians, and community bearers to review and refine every detail.',
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-2"
            >
              <h3 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">{pillar.title}</h3>
              <p className="text-sm text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">{pillar.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings } = useData();
  const { showToast } = useToast();
  const [formType, setFormType] = useState<'general' | 'school'>('general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const events = [
    {
      date: 'Monthly · First Saturday',
      title: 'Online Darangen & Okir Reading Circle',
      place: 'Virtual Community Gathering (Free Registration)',
    },
    {
      date: 'Schools & Universities · Year-Round',
      title: 'Malong Draping & Kulintang Heritage Workshops',
      place: 'In-Person (Metro Manila, Cebu, Mindanao) or Remote',
    },
  ];

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-12 border-b border-[#D4A437]/30">
        <div className="max-w-5xl mx-auto space-y-3">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Community &amp; Inquiries</p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#FBF4E4]">Contact &amp; Community</h1>
          <p className="text-sm sm:text-base text-[#F5EBD6]/80 max-w-2xl">
            Reach out for cultural corrections, school workshop invitations, artisan collaborations, or custom royal heirloom commissions.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-6">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setFormType('general');
                setSubmitted(false);
              }}
              className={`px-4 py-2 rounded text-xs font-semibold cursor-pointer ${
                formType === 'general'
                  ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                  : 'border border-[#D4A437]/40'
              }`}
            >
              General &amp; Advisory Note
            </button>
            <button
              type="button"
              onClick={() => {
                setFormType('school');
                setSubmitted(false);
              }}
              className={`px-4 py-2 rounded text-xs font-semibold cursor-pointer ${
                formType === 'school'
                  ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                  : 'border border-[#D4A437]/40'
              }`}
            >
              School Visit &amp; Collaboration
            </button>
          </div>

          {submitted ? (
            <div className="p-6 rounded-lg bg-[#1E7F74]/15 border border-[#1E7F74] space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#1E7F74] dark:text-[#F2C96B]">
                <Check className="w-5 h-5" />
                <span>Assalamu Alaikum — Message Received</span>
              </div>
              <p className="text-sm leading-relaxed">
                Thank you for writing to Potre Maamor. Our cultural stewardship and artisan desk responds within 1–2 business days.
              </p>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSending(true);
                try {
                  await addDoc(collection(db, 'messages'), {
                    name: name.trim(),
                    email: email.trim(),
                    organization: formType === 'school' ? organization.trim() : '',
                    type: formType,
                    message: message.trim(),
                    read: false,
                    createdAt: new Date().toISOString(),
                  });
                  setSubmitted(true);
                  setName('');
                  setEmail('');
                  setOrganization('');
                  setMessage('');
                  showToast('Message sent to Potre Maamor stewardship desk.', 'success');
                } catch {
                  showToast('Unable to send message right now. Please try again.', 'error');
                } finally {
                  setSending(false);
                }
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="c-name">Your Name</label>
                  <input
                    id="c-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="c-email">Email Address</label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              </div>
              {formType === 'school' && (
                <div>
                  <label className="block text-xs font-medium mb-1" htmlFor="c-org">
                    School, Museum, or Organization
                  </label>
                  <input
                    id="c-org"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Institution name & preferred month"
                    className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="c-msg">
                  {formType === 'school'
                    ? 'Workshop Topic or Collaboration Details'
                    : 'Message or Cultural Advisory Note'}
                </label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    formType === 'school'
                      ? 'Share student age group, audience size, and preferred topics...'
                      : 'Write your question, artisan inquiry, or elder review note...'
                  }
                  className="w-full px-3 py-2.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="px-6 py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-60 text-[#FBF4E4] text-sm font-semibold border border-[#D4A437] cursor-pointer"
              >
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4] space-y-4">
            <h2 className="font-display text-xl text-[#F2C96B]">Direct Channels</h2>
            <p className="text-xs text-[#F5EBD6]/80">
              Connect for sizing guidance, bulk balikbayan gift boxes, or school visits.
            </p>
            <div className="space-y-2.5">
              <a
                href={`mailto:${settings.contactEmail}`}
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-[#2B060B] border border-[#D4A437]/35 text-xs font-medium hover:border-[#D4A437]"
              >
                <Mail className="w-4 h-4 text-[#F2C96B]" />
                <span>{settings.contactEmail}</span>
              </a>
              <a
                href={safeExternalUrl(settings.whatsappUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-[#2B060B] border border-[#D4A437]/35 text-xs font-medium hover:border-[#D4A437]"
              >
                <MessageCircle className="w-4 h-4 text-[#F2C96B]" />
                <span>WhatsApp &amp; Messenger Concierge ({settings.contactPhone})</span>
              </a>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
              <Calendar className="w-4 h-4" />
              <span>Upcoming Cultural Gatherings</span>
            </div>
            <div className="divide-y divide-[#D4A437]/25 space-y-3">
              {events.map((ev) => (
                <div key={ev.title} className="pt-3 first:pt-0 space-y-1">
                  <p className="text-[11px] font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">{ev.date}</p>
                  <h3 className="font-display text-base font-semibold">{ev.title}</h3>
                  <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">{ev.place}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LegalPage: React.FC = () => {
  const { settings } = useData();
  const [tab, setTab] = useState<'cultural' | 'shipping' | 'returns' | 'privacy' | 'terms'>('cultural');

  const tabs = [
    { id: 'cultural', label: 'Cultural-Use & Respect Policy' },
    { id: 'shipping', label: 'Shipping Policy' },
    { id: 'returns', label: 'Returns & Exchanges' },
    { id: 'privacy', label: 'Privacy Policy' },
    { id: 'terms', label: 'Terms of Service' },
  ] as const;

  const content: Record<typeof tab, { title: string; paragraphs: string[] }> = {
    cultural: {
      title: 'Cultural-Use & Respect Policy',
      paragraphs: [
        'Maranao heritage belongs to the Maranao people of Ranao and the diaspora. Potre Maamor invites Filipinos and international friends to learn about, wear, and display Maranao textiles and okir works with informed gratitude rather than costume or caricature.',
        'We encourage wearers to read the accompanying story card for every malong, kombong, or brass piece, avoid pairing sacred or modest ceremonial garments with disrespectful styling, and credit Maranao origin towns such as Tugaya, Lumbayanague, Marantao, and Marawi whenever sharing publicly.',
        'All Potre Maamor fragrances and soaps follow halal-friendly, alcohol-free standards respectful of Islamic daily life.',
      ],
    },
    shipping: {
      title: 'Shipping & Artisan Dispatch',
      paragraphs: [
        `Complimentary courier shipping applies automatically across the Philippines for orders of ₱${(settings.freeShippingThreshold || 3500).toLocaleString()} or above. Standard domestic delivery for orders under ₱${(settings.freeShippingThreshold || 3500).toLocaleString()} is a flat ₱${settings.shippingFee ?? 180}.`,
        'In-stock pieces dispatch within 2–4 business days; hand-loomed custom landap or Tugaya inlaid brass commissions may require 10–18 days, communicated transparently prior to dispatch.',
      ],
    },
    returns: {
      title: 'Returns & Exchanges',
      paragraphs: [
        settings.returnPolicyText,
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      paragraphs: [
        'Potre Maamor collects only the contact and delivery details necessary to deliver weekly cultural stories (when subscribed) or fulfill heritage orders.',
        'We never sell, rent, or trade reader or patron information to third-party brokers.',
      ],
    },
    terms: {
      title: 'Terms of Service',
      paragraphs: [
        'Educational essays, glossary definitions, and classroom lesson downloads on Potre Maamor may be used freely by teachers, students, and community groups with attribution to Potre Maamor and Maranao cultural bearers.',
        'All prices are listed in Philippine Pesos (PHP). Handmade variations in hand-loomed langkit tension or lost-wax brass patina are natural signatures of authentic artisan work.',
      ],
    },
  };

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-12 border-b border-[#D4A437]/30">
        <div className="max-w-5xl mx-auto space-y-2">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Policies &amp; Ethics</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#FBF4E4]">Legal &amp; Cultural Stewardship Info</h1>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                tab === item.id
                  ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                  : 'bg-[#F5EBD6] dark:bg-[#3A080F] border border-[#D4A437]/35'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <article className="p-6 sm:p-10 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E7F74] dark:text-[#F2C96B]">
            <ShieldCheck className="w-4 h-4" />
            <span>Potre Maamor Policy Standard</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
            {content[tab].title}
          </h2>
          {content[tab].paragraphs.map((p, i) => (
            <p key={i} className="text-sm sm:text-base text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
              {p}
            </p>
          ))}
        </article>
      </div>
    </div>
  );
};
