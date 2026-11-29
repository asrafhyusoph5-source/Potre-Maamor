import { GalleryItem, QuizQuestion, VoiceStory } from '../types/heritage';

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'What does the name "Maranao" literally mean?',
    options: [
      'People of the Sea',
      'People of the Lake',
      'Weavers of Gold',
      'Guardians of the Forest'
    ],
    correctIndex: 1,
    explanation: 'Derived from "Ranao" (lake), Maranao means People of the Lake—referring to Lake Lanao in highland Mindanao.',
    relatedSlug: 'history-origins'
  },
  {
    id: 'q2',
    question: 'What are the Pat a Pangampong a Ranao?',
    options: [
      'The four musical gongs of kulintang',
      'The Four Principal Domains of traditional Lanao governance',
      'Four seasonal weaving harvests',
      'The four decorative seams of a malong'
    ],
    correctIndex: 1,
    explanation: 'Bayabao, Masiu, Onayan, and Baloi form the Pat a Pangampong a Ranao—the federated principalities of Lake Lanao.',
    relatedSlug: 'history-origins'
  },
  {
    id: 'q3',
    question: 'What does the royal title "Potre" signify in Maranao society?',
    options: [
      'Master brass caster',
      'Princess / noble daughter',
      'Epic chanter',
      'Boat navigator'
    ],
    correctIndex: 1,
    explanation: 'Potre means princess and embodies dignity, diplomacy, and stewardship of family honor.',
    relatedSlug: 'royalty-structure'
  },
  {
    id: 'q4',
    question: 'Which narrow handwoven strips distinguish a ceremonial Malong a Landap?',
    options: [
      'Langkit',
      'Panolong',
      'Dabakan',
      'Kalawag'
    ],
    correctIndex: 0,
    explanation: 'Langkit are intricate backstrap-loomed tapestry bands sewn vertically and horizontally onto a malong a landap.',
    relatedSlug: 'traditional-clothing'
  },
  {
    id: 'q5',
    question: 'In Maranao visual art, what does the curling "Pako Rabong" okir motif depict?',
    options: [
      'A crescent moon over water',
      'An unfolding young fern leaf symbolizing continuous growth',
      'A royal sailing vessel',
      'A mountain rice terrace'
    ],
    correctIndex: 1,
    explanation: 'Pako rabong depicts the unfolding young fern frond, symbolizing vitality, humility, and steady growth.',
    relatedSlug: 'okir-arts'
  },
  {
    id: 'q6',
    question: 'How does the traditional Torogan royal house withstand earthquakes?',
    options: [
      'Deep concrete foundations',
      'Iron bolts along every corner',
      'Massive timber posts resting freely atop flat river boulders',
      'Hollow bamboo floating pontoons'
    ],
    correctIndex: 2,
    explanation: 'Resting timber tukod posts on river stones allows the entire structure to glide and absorb seismic shock without snapping.',
    relatedSlug: 'architecture-torogan'
  },
  {
    id: 'q7',
    question: 'Which UNESCO-recognized Maranao oral epic recounts the kingdom of Bembaran and Prince Bantugan?',
    options: [
      'Hudhud',
      'Darangen',
      'Biag ni Lam-ang',
      'Ulahingan'
    ],
    correctIndex: 1,
    explanation: 'The Darangen spans 17 cycles and over 72,000 chanted lines, preserved by master chanters (onor).',
    relatedSlug: 'literature-darangen'
  },
  {
    id: 'q8',
    question: 'Which fragrant native white scallion is essential to authentic Maranao palapa?',
    options: [
      'Sakurab',
      'Sili labuyo',
      'Tanglad',
      'Bawang'
    ],
    correctIndex: 0,
    explanation: 'Sakurab—crisp highland white scallions from Lanao—gives palapa its beloved signature aroma and sweetness.',
    relatedSlug: 'food-hospitality'
  }
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Royal Court Regalia in Crimson Velvet & Landap',
    category: 'Clothing',
    image: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
    alt: 'Maranao princess dressed in modest crimson velvet blouse, gold filigree crown, and handwoven landap malong',
    caption: 'Modest Maranao royal court dress unites velvet gold-thread embroidery with a handwoven malong a landap and flowing kombong veil.',
    provenance: 'Potre Maamor Curatorial Portrait · Inspired by Lanao del Sur royal houses'
  },
  {
    id: 'gal-2',
    title: 'Landap Textile & Backstrap Langkit Geometry',
    category: 'Clothing',
    image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
    alt: 'Close-up of crimson malong a landap with antique gold, teal, and purple geometric langkit weave',
    caption: 'Each langkit panel is woven separately on a backstrap loom before being hand-joined to solid crimson cloth—a test of patience and mathematical symmetry.',
    provenance: 'Lumbayanague & Marantao Weaving Tradition'
  },
  {
    id: 'gal-3',
    title: 'Tugaya Brass Kendi & Pako Rabong Carving',
    category: 'Okir',
    image: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    alt: 'Hand-cast brass kendi vessel next to carved hardwood okir pako rabong scrollwork',
    caption: 'Lost-wax cast brassware from Tugaya paired with hand-chiseled pako rabong relief—the dual pillars of okir a dato craftsmanship.',
    provenance: 'Tugaya Artisan Guild Archive'
  },
  {
    id: 'gal-4',
    title: 'Ancestral Torogan Overlooking Lake Lanao',
    category: 'Architecture',
    image: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg',
    alt: 'Monumental Torogan royal house overlooking misty Lake Lanao with carved panolong beams',
    caption: 'Flared panolong beams project outward like protective prows above Lake Lanao, announcing royal hospitality and shared community refuge.',
    provenance: 'Lake Lanao Heritage Shoreline'
  },
  {
    id: 'gal-5',
    title: 'Ceremonial Kulintang & Dabakan Ensemble',
    category: 'Events',
    image: '/src/assets/images/kulintang_brass_ensemble_1795964814458.jpg',
    alt: 'Maranao elders playing eight graduated brass kulintang gongs and dabakan drum by candlelight',
    caption: 'Eight graduated brass gongs converse with the upright dabakan drum during weddings, enthronements, and community kandori.',
    provenance: 'Marawi Cultural Gathering'
  },
  {
    id: 'gal-6',
    title: 'Halal Botanical Attar Craftsmanship',
    category: 'People',
    image: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    alt: 'Faceted crystal halal attar perfume bottle surrounded by agarwood and jasmine blossoms',
    caption: 'Alcohol-free attars honor Islamic purification before prayer while celebrating Southeast Asian agarwood and highland florals.',
    provenance: 'Marawi Botanical Apothecary'
  },
  {
    id: 'gal-7',
    title: 'Study of the Royal Sarimanok Crest',
    category: 'Okir',
    svgVisual: 'sarimanok',
    alt: 'Stylized gold okir vector plate illustrating the Sarimanok crest and curling tail plumes',
    caption: 'Architectural study of the Sarimanok motif, where curling fern scrolls transition seamlessly into luminous plumage.',
    provenance: 'Potre Maamor Motif Plate 01'
  },
  {
    id: 'gal-8',
    title: 'Pat a Pangampong Sacred Lake Cartography',
    category: 'People',
    svgVisual: 'lake-lanao',
    alt: 'Illustrated heritage map of Lake Lanao showing Bayabao, Masiu, Onayan, and Baloi',
    caption: 'The Four Principal Domains encircle Ranao in balanced stewardship—binding upland forests, lakeside rice fields, and artisan towns.',
    provenance: 'Potre Maamor Cartographic Archive'
  }
];

export const VOICES_OF_LANAO: VoiceStory[] = [
  {
    id: 'voice-1',
    name: 'Baicon Disomimba',
    role: 'Master Langkit Weaver (34 years at the loom)',
    community: 'Lumbayanague, Lanao del Sur',
    quote: 'When my granddaughter counts the warp threads beside me, she is counting the footsteps of women who wove peace before her.',
    excerpt: 'Baicon learned backstrap weaving at age eleven by candlelight. Today she mentors twelve young mothers in Lumbayanague so fair-trade landap commissions fund university tuition.'
  },
  {
    id: 'voice-2',
    name: 'Ustadh Macmod Pangcoga',
    role: 'Third-Generation Lost-Wax Brass Caster',
    community: 'Tugaya, Lanao del Sur',
    quote: 'Brass remembers the patience of the fire. Rush the clay mold and the okir blurs; respect the ember and it shines for a century.',
    excerpt: 'Operating a riverside foundry along Lake Lanao, Ustadh Macmod produces ceremonial kendi and kulintang gongs while teaching local youth traditional mold-carving.'
  },
  {
    id: 'voice-3',
    name: 'Bai Norhanie Alonto',
    role: 'Darangen Oral Tradition Keeper & Educator',
    community: 'Marawi City, Lanao del Sur',
    quote: 'In the Darangen, honor is never loud. A true leader speaks softly enough that every guest feels safe inside the torogan.',
    excerpt: 'Following the displacement of 2017, Bai Norhanie helped organize community reading circles preserving pananaroon proverbs and bilingual Darangen workshops for high schoolers.'
  },
  {
    id: 'voice-4',
    name: 'Datu Khalid Marohombsar',
    role: 'Heritage Woodcarver & Panolong Restorer',
    community: 'Marantao, Lanao del Sur',
    quote: 'A chisel never forces the wood—it reveals the pako rabong already sleeping inside the grain.',
    excerpt: 'Specializing in traditional mortise-and-tenon joinery without iron nails, Datu Khalid advises provincial heritage teams restoring surviving timber beams.'
  }
];

export interface EducatorPack {
  id: string;
  level: string;
  title: string;
  duration: string;
  summary: string;
  objectives: string[];
  filename: string;
}

export const EDUCATOR_PACKS: EducatorPack[] = [
  {
    id: 'edu-1',
    level: 'Grades 4–6 · Araling Panlipunan',
    title: 'People of the Lake: Geography, Malong & Hospitality',
    duration: '2 Class Sessions (90 mins)',
    summary: 'Introduces young learners to Lake Lanao, basic Maranao greetings, how a malong is worn, and the culture of welcoming guests.',
    objectives: [
      'Locate Lake Lanao and identify the meaning of Maranao ("People of the Lake").',
      'Recognize at least three ways a malong functions in daily life.',
      'Practice respectful cultural vocabulary using the Potre Maamor glossary.'
    ],
    filename: 'potre-maamor-lesson-grades-4-6.html'
  },
  {
    id: 'edu-2',
    level: 'Grades 7–10 · Arts & Philippine History',
    title: 'Okir Geometry, Torogan Engineering & the Pat a Pangampong',
    duration: '3 Class Sessions (135 mins)',
    summary: 'Explores okir a dato vs okir a bai, seismic engineering of the Torogan, and federated governance across the four principalities.',
    objectives: [
      'Compare curvilinear pako rabong motifs with geometric langkit patterns.',
      'Explain how river-stone foundations protect the Torogan during earthquakes.',
      'Analyze Maranao oral governance under taritib ago igma.'
    ],
    filename: 'potre-maamor-lesson-high-school.html'
  },
  {
    id: 'edu-3',
    level: 'University & Cultural Workshops',
    title: 'The Darangen Epic, Maratabat & Contemporary Marawi Resilience',
    duration: 'Seminar Module (120 mins)',
    summary: 'Examines UNESCO intangible heritage safeguarding, ethical reading of maratabat, and living artisan economies in Tugaya and Marawi.',
    objectives: [
      'Evaluate the Darangen as a repository of law, diplomacy, and aesthetics.',
      'Distinguish authentic ethical maratabat from common media misconceptions.',
      'Connect fair-trade artisan patronage to post-conflict cultural revitalization.'
    ],
    filename: 'potre-maamor-seminar-darangen.html'
  }
];
