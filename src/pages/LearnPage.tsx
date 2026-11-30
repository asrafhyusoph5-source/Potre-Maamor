import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Download, RotateCcw, Search, Volume2 } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { EDUCATOR_PACKS, QUIZ_QUESTIONS } from '../data/quizAndGallery';
import { trackEvent } from '../lib/analytics';
import { downloadCulturalDocument } from '../lib/pdfGenerator';
import { PageRoute } from '../types/heritage';
import { OkirHeaderDivider } from '../components/OkirOrnaments';

interface LearnPageProps {
  onNavigate: (page: PageRoute, slug?: string) => void;
}

export const LearnPage: React.FC<LearnPageProps> = ({ onNavigate }) => {
  const { glossary } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [letterFilter, setLetterFilter] = useState<string>('All');

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);

  const categories = ['All', 'Royalty & Society', 'Art & Textiles', 'Architecture & Music', 'Faith & Values', 'Culinary & Life'];
  const letters = ['All', 'A', 'B', 'D', 'G', 'K', 'L', 'M', 'N', 'O', 'P', 'T'];

  const filteredTerms = useMemo(() => {
    return glossary.filter((term) => {
      const matchesCat = categoryFilter === 'All' || term.category === categoryFilter;
      const matchesLetter = letterFilter === 'All' || term.term.toUpperCase().startsWith(letterFilter);
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        term.term.toLowerCase().includes(q) ||
        term.definition.toLowerCase().includes(q) ||
        term.culturalContext.toLowerCase().includes(q);
      return matchesCat && matchesLetter && matchesQuery;
    });
  }, [categoryFilter, glossary, letterFilter, searchQuery]);

  const speakTerm = (word: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.rate = 0.85;
      window.speechSynthesis.speak(utter);
    }
  };

  const currentQuestion = QUIZ_QUESTIONS[quizIndex];

  const handleChooseOption = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === currentQuestion.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 < QUIZ_QUESTIONS.length) {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      setQuizCompleted(true);
      trackEvent('quiz_complete', { score, total: QUIZ_QUESTIONS.length });
    }
  };

  const resetQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setQuizCompleted(false);
    setCopiedResult(false);
  };

  const getResultTitle = () => {
    if (score >= 7) return 'Keeper of the Torogan';
    if (score >= 5) return 'Scholar of Ranao';
    return 'Curious Traveler to the Lake';
  };

  const handleCopyShareCard = async () => {
    const shareText = `I scored ${score}/${QUIZ_QUESTIONS.length} ("${getResultTitle()}") on the Potre Maamor Maranao Heritage Quiz! Wear the Heritage. Know the Story.`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2500);
    } catch {
      setCopiedResult(true);
    }
  };

  const readingList = [
    {
      title: 'Darangen: Epic of the Maranao People (UNESCO / MSU-Iligan Studies)',
      author: 'Recorded & translated with Maranao onor chanters',
      note: 'Essential primary oral epic literature preserving Bembaran heritage.',
    },
    {
      title: 'Okir: The Epiphany of Philippine Graphic Art',
      author: 'Dr. Nagasura T. Madale',
      note: 'Foundational analysis of Maranao okir symbolism, aesthetics, and cultural context.',
    },
    {
      title: 'The Maranao: People of the Lake & Pat a Pangampong',
      author: 'Mamitua Saber & Mindanao State University Folklore Archives',
      note: 'Historical sociology of Lanao’s four federated principalities and taritib.',
    },
    {
      title: 'Tugaya Safeguarding Dossier: Brassware, Woodcarving & Weaving',
      author: 'NCCA & UNESCO Intangible Cultural Heritage Register',
      note: 'Documentation of living master artisans along Lake Lanao’s western shore.',
    },
  ];

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      {/* Header */}
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-12 border-b border-[#D4A437]/30">
        <div className="max-w-7xl mx-auto space-y-3">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Language, Quiz &amp; Classroom Tools</p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#FBF4E4]">Learn Maranao Heritage</h1>
          <p className="text-sm sm:text-base text-[#F5EBD6]/80 max-w-2xl">
            Explore our 24-term A–Z Maranao glossary with spoken pronunciation cues, test your knowledge with our cultural quiz, and download classroom lesson guides.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-20">
        {/* 1. MARANAO GLOSSARY */}
        <section aria-labelledby="glossary-heading" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                {glossary.length} Essential Words
              </p>
              <h2 id="glossary-heading" className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4] mt-1">
                Searchable Maranao Glossary
              </h2>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search terms, motifs, or meanings..."
                aria-label="Search Maranao glossary"
                className="w-full pl-10 pr-4 py-2.5 rounded-md border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-sm"
              />
            </div>
          </div>

          {/* Category & A-Z Filters */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                      : 'bg-[#F5EBD6] dark:bg-[#3A080F] text-[#2A070C] dark:text-[#F5EBD6] border border-[#D4A437]/30'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {letters.map((ltr) => (
                <button
                  key={ltr}
                  type="button"
                  onClick={() => setLetterFilter(ltr)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold tabular-nums cursor-pointer ${
                    letterFilter === ltr
                      ? 'bg-[#D4A437] text-[#2A070C]'
                      : 'border border-[#D4A437]/30 text-[#5C3A3F] dark:text-[#F5EBD6]/75 hover:border-[#D4A437]'
                  }`}
                >
                  {ltr}
                </button>
              ))}
            </div>
          </div>

          {filteredTerms.length === 0 ? (
            <div className="p-8 rounded-xl border border-[#D4A437]/35 text-center space-y-2">
              <p className="font-display text-lg">No glossary entries match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                  setLetterFilter('All');
                }}
                className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTerms.map((item) => (
                <article
                  key={item.id}
                  className="p-5 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                          {item.category}
                        </p>
                        <h3 className="font-display text-xl text-[#2A070C] dark:text-[#FBF4E4] mt-0.5">
                          {item.term}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakTerm(item.term)}
                        aria-label={`Play pronunciation for ${item.term}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D4A437]/45 text-[11px] font-medium text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 cursor-pointer shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{item.pronunciation}</span>
                      </button>
                    </div>
                    <p className="text-sm font-medium text-[#2A070C] dark:text-[#FBF4E4] leading-relaxed">
                      {item.definition}
                    </p>
                  </div>
                  <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 pt-2 border-t border-[#D4A437]/20 leading-relaxed">
                    {item.culturalContext}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <OkirHeaderDivider />

        {/* 2. INTERACTIVE QUIZ */}
        <section aria-labelledby="quiz-heading" className="rounded-xl border border-[#D4A437]/45 bg-[#4A0A12] text-[#FBF4E4] p-6 sm:p-10">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <div>
                <p className="text-xs tracking-widest uppercase text-[#F2C96B]">Interactive Cultural Challenge</p>
                <h2 id="quiz-heading" className="font-display text-2xl sm:text-3xl mt-1">
                  How Well Do You Know the Maranao?
                </h2>
              </div>
              {!quizCompleted && (
                <span className="text-xs text-[#F2C96B] font-semibold tabular-nums">
                  Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                </span>
              )}
            </div>

            {!quizCompleted ? (
              <div className="space-y-5">
                <p className="text-lg sm:text-xl font-medium text-[#FBF4E4] leading-snug">
                  {currentQuestion.question}
                </p>

                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    let btnStyle = 'bg-[#2B060B] border-[#D4A437]/35 text-[#F5EBD6] hover:border-[#D4A437]';
                    if (selectedOption !== null) {
                      if (isCorrect) {
                        btnStyle = 'bg-[#1E7F74] border-[#F2C96B] text-[#FBF4E4]';
                      } else if (isPicked) {
                        btnStyle = 'bg-[#8B0F1F] border-[#F2C96B] text-[#FBF4E4]';
                      } else {
                        btnStyle = 'bg-[#2B060B]/60 border-[#D4A437]/20 text-[#F5EBD6]/60';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => handleChooseOption(idx)}
                        className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${btnStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="p-4 rounded-lg bg-[#2B060B] border border-[#D4A437]/40 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#F2C96B]">
                      {selectedOption === currentQuestion.correctIndex ? 'Correct Answer' : 'Cultural Note'}
                    </p>
                    <p className="text-sm text-[#F5EBD6]/90 leading-relaxed">{currentQuestion.explanation}</p>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('culture', currentQuestion.relatedSlug)}
                        className="text-xs text-[#F2C96B] underline cursor-pointer"
                      >
                        Read full chapter in Culture Hub
                      </button>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="px-5 py-2.5 rounded-md bg-[#D4A437] text-[#2A070C] text-xs font-semibold cursor-pointer"
                      >
                        {quizIndex + 1 < QUIZ_QUESTIONS.length ? 'Next Question' : 'View Result Card'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-6 sm:p-8 rounded-xl bg-[#2B060B] border border-[#D4A437]/50 text-center space-y-4">
                <p className="text-xs uppercase tracking-widest text-[#F2C96B]">Your Heritage Result Card</p>
                <h3 className="font-display text-3xl text-[#FBF4E4]">{getResultTitle()}</h3>
                <p className="text-2xl font-display text-[#F2C96B] tabular-nums">
                  {score} / {QUIZ_QUESTIONS.length} Correct
                </p>
                <p className="text-sm text-[#F5EBD6]/80 max-w-md mx-auto">
                  Share your cultural milestone with friends or explore any missed topics inside the Culture Hub.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCopyShareCard}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#D4A437] text-[#2A070C] text-xs font-semibold cursor-pointer"
                  >
                    {copiedResult ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedResult ? 'Copied Share Summary' : 'Copy Shareable Result'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetQuiz}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#D4A437]/50 text-[#FBF4E4] text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retake Quiz</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. EDUCATOR RESOURCES & READING LIST */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                For Teachers &amp; Schools
              </p>
              <h2 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4] mt-1">
                Educator Lesson Plans
              </h2>
            </div>

            <div className="space-y-4">
              {EDUCATOR_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                      {pack.level} · {pack.duration}
                    </span>
                  </div>
                  <h3 className="font-display text-xl text-[#2A070C] dark:text-[#FBF4E4]">{pack.title}</h3>
                  <p className="text-sm text-[#3D1218]/90 dark:text-[#F5EBD6]/85">{pack.summary}</p>
                  <ul className="space-y-1 text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 list-disc pl-4">
                    {pack.objectives.map((obj) => (
                      <li key={obj}>{obj}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCulturalDocument(
                        pack.filename,
                        pack.title,
                        pack.objectives.map((o, idx) => ({
                          heading: `Learning Objective ${idx + 1}`,
                          body: `${o} Suggested reference: Potre Maamor Culture Hub (${pack.level}).`,
                        }))
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437]/50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F2C96B]" />
                    <span>Download Lesson Plan</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                Curated References
              </p>
              <h2 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4] mt-1">
                Reading List
              </h2>
            </div>

            <div className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] divide-y divide-[#D4A437]/25 space-y-4">
              {readingList.map((book) => (
                <div key={book.title} className="pt-4 first:pt-0 space-y-1">
                  <div className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-[#8B0F1F] dark:text-[#F2C96B] shrink-0 mt-1" />
                    <div>
                      <h3 className="font-display text-base font-semibold">{book.title}</h3>
                      <p className="text-xs text-[#8B0F1F] dark:text-[#F2C96B]">{book.author}</p>
                      <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 mt-1 leading-relaxed">
                        {book.note}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
