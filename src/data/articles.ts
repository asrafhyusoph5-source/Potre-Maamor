import { CultureArticle } from '../types/heritage';

// Note: Historical dates, genealogical traditions, and regional variations across
// the Pat a Pangampong a Ranao should undergo periodic review: [verify with Maranao cultural bearers]

export const CULTURE_ARTICLES: CultureArticle[] = [
  {
    id: 'art-1',
    slug: 'history-origins',
    chapterNumber: '01',
    title: 'History and Origins: People of Lake Lanao',
    subtitle: 'From the shores of Ranao to the Pat a Pangampong a Ranao',
    category: 'History & Origins',
    readTime: '4 min read',
    heroImage: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg',
    heroAlt: 'Traditional Maranao torogan overlooking misty Lake Lanao at golden hour',
    summary:
      'Trace how the Maranao—literally "People of the Lake"—shaped one of Southeast Asia’s enduring highland civilizations around Lake Lanao through kinship, Islamic governance, and fierce independence.',
    paragraphs: [
      'High in the volcanic highlands of Mindanao lies Lake Lanao, known to its people as Ranao. From its cool alpine waters comes the name Maranao—People of the Lake. Long before European sails reached the archipelago, communities settled along these fertile shores, cultivating rice terraces, navigating wooden boats, and trading woven cloth and brassware across Mindanao and the Malay world.',
      'Maranao society organized itself into the Pat a Pangampong a Ranao—the Four Principal Domains of Lanao: Bayabao, Masiu, Onayan, and Baloi. Rather than a single centralized monarchy, these four sovereign encampments operated through consensus, shared royal lineages (silsila), and reciprocal treaties known as taritib ago igma.', // [verify with Maranao cultural bearers]
      'With the arrival of Islam in Mindanao—transmitted through teachers and kin networks linked to Shariff Kabunsuan and the Maguindanao and Sulu sultanates—Islamic jurisprudence harmonized with ancestral custom. Mosques (masjid) rose beside royal houses, and Arabic script inspired kiriman and Maranao calligraphy.',
      'Across centuries of Spanish expeditions, American colonial campaigns, and modern upheaval, the Maranao defended Lake Lanao with remarkable unity. Whether through diplomacy or resolute resistance, their sovereignty of spirit preserved an unbroken cultural memory that still anchors every Maranao home today.'
    ],
    pullQuote: {
      text: 'The lake is not merely geography; Ranao is the mirror in which Maranao memory recognizes itself.',
      attribution: 'Oral history tradition of Lanao del Sur'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'Lake Lanao sits roughly 700 meters above sea level and is one of the oldest ancient lakes on Earth, making the Maranao one of the few highland Islamic maritime-lake cultures in Southeast Asia.'
    },
    inlineTerms: [
      { term: 'Ranao', pronunciation: 'RAH-now', meaning: 'Lake; the ancestral name of Lake Lanao.' },
      { term: 'Pangampong', pronunciation: 'pah-ngahm-PONG', meaning: 'Traditional Maranao principality or federated domain.' },
      { term: 'Taritib ago Igma', pronunciation: 'tah-ree-TEEB ah-GO EEG-mah', meaning: 'Customary law and ancestral consensus governing governance.' }
    ],
    relatedProductIds: ['prod-10', 'prod-19', 'prod-7'],
    interactiveType: 'timeline',
    verificationNote: '[verify with Maranao cultural bearers] Confirm exact local phrasing and ordering of the Four Principal Domains across municipal royal houses.'
  },
  {
    id: 'art-2',
    slug: 'royalty-structure',
    chapterNumber: '02',
    title: 'Royalty, Titles, and the Meaning of Potre',
    subtitle: 'Understanding Sultan, Datu, Bai, Potre, and royal etiquette',
    category: 'Royalty & Society',
    readTime: '4 min read',
    heroImage: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
    heroAlt: 'Maranao princess in royal crimson velvet and gold regalia standing inside a gilded torogan hall',
    summary:
      'Maranao nobility is not isolated spectacle—it is a web of kinship, stewardship, and ceremonial responsibility embodied in titles such as Sultan, Datu, Bai, and Potre.',
    paragraphs: [
      'In Maranao tradition, every recognized lineage traces its place within the sixteen royal houses (Panoroganan) and supporting datu lines. Male leaders carry titles such as Sultan, Datu, or Radiamoda, while noble women hold deeply respected titles including Bai a Labi, Bae, and Potre.',
      'The title Potre—meaning princess—signifies far more than ornament. A Potre represents dignity (maratabat), grace under scrutiny, mediation between families, and stewardship of ancestral heirlooms. Historically, unmarried royal daughters lived in the lamin, an elevated chamber of the torogan, where they learned weaving, diplomacy, and etiquette.', // [verify with Maranao cultural bearers]
      'Royal etiquette, called adat, governs posture, speech, hospitality, and ceremonial seating. Even during celebratory gatherings such as weddings (kakawing) or enthronements (kandatu), elders recite genealogies (silsila) so both families remember their shared bloodlines and mutual duties.',
      'When Potre Maamor invokes the word Potre alongside Maamor—meaning serene, prosperous, and blessed—it invites every wearer and learner to embody quiet nobility rooted in service and honor.'
    ],
    pullQuote: {
      text: 'True nobility in Lanao is measured not by the height of one’s throne, but by the peace one secures for kin and neighbor.',
      attribution: 'Maranao elder counsel on Adat'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'Maranao royal titles are not strictly inherited by firstborn sons alone; multiple co-rulers rotate or share titles across sub-lineages through consensus among the council of elders.'
    },
    inlineTerms: [
      { term: 'Potre', pronunciation: 'poh-TREH', meaning: 'Royal princess; title of dignity and noble lineage.' },
      { term: 'Bai a Labi', pronunciation: 'bah-EE ah LAH-bee', meaning: 'Highest female royal title, counterpart to the Sultan.' },
      { term: 'Silsila', pronunciation: 'seel-SEE-lah', meaning: 'Written or oral royal genealogy linking Maranao families.' }
    ],
    relatedProductIds: ['prod-18', 'prod-1', 'prod-11'],
    verificationNote: '[verify with Maranao cultural bearers] Nuances between Bai a Labi and regional female titles differ across Unayan and Bayabao.'
  },
  {
    id: 'art-3',
    slug: 'traditional-clothing',
    chapterNumber: '03',
    title: 'Traditional Clothing: The Malong and Royal Weaving',
    subtitle: 'Landap geometry, kombong modesty, tubao, and wearing traditions',
    category: 'Clothing & Textiles',
    readTime: '5 min read',
    heroImage: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
    heroAlt: 'Close-up of handwoven crimson Maranao malong a landap with gold, teal, and purple langkit bands',
    summary:
      'From cradle to grave, the tubular malong accompanies every Maranao milestone—crafted in handwoven landap panels, worn in dozens of ways, and paired with modest royal attire.',
    paragraphs: [
      'No garment in the Philippine archipelago is as versatile or symbolically rich as the Maranao malong. Sewn into a generous cylinder of handwoven cotton or silk, a single malong serves as skirt, dress, ceremonial wrap, baby sling, travel cloak, and prayer covering.',
      'Among its many forms, the malong a landap stands supreme. Its solid crimson, deep maroon, or golden yellow field is intersected vertically and horizontally by narrow tapestry strips called langkit—woven separately on backstrap looms using intricate geometric patterns in teal, purple, and antique gold.', // [verify with Maranao cultural bearers]
      'In royal and formal gatherings, women pair the landap malong with a long-sleeved velvet or silk blouse (aribang or bangkala) adorned with gold-coin buttons and modest headscarves (kombong). Men wear tailored high-collared jackets over folded malong and wrap the woven tubao around the crown.',
      'Because Islamic modesty harmonizes naturally with Maranao royal dress, beauty is expressed through luminous fabric drape, meticulous beadwork, and disciplined color—never exposure.'
    ],
    pullQuote: {
      text: 'The malong holds a Maranao from the first lullaby in the cradle to the final quiet fold of remembrance.',
      attribution: 'Tugaya & Lumbayanague weaving proverb'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'A master weaver can spend weeks crafting just the narrow horizontal and vertical langkit panels before joining them into a single ceremonial malong a landap.'
    },
    inlineTerms: [
      { term: 'Malong a Landap', pronunciation: 'MAH-long ah lahn-DAHP', meaning: 'Ceremonial tubular garment joined with woven langkit bands.' },
      { term: 'Langkit', pronunciation: 'lahng-KEET', meaning: 'Handwoven decorative tapestry strips sewn onto a landap malong.' },
      { term: 'Kombong', pronunciation: 'kohm-BONG', meaning: 'Modest traditional Maranao veil or headscarf worn with dignity.' }
    ],
    relatedProductIds: ['prod-1', 'prod-2', 'prod-3', 'prod-4'],
    interactiveType: 'malong-guide',
    verificationNote: '[verify with Maranao cultural bearers] Confirm regional naming of blouse styles and ceremonial draping folds.'
  },
  {
    id: 'art-4',
    slug: 'okir-arts',
    chapterNumber: '04',
    title: 'Okir and Maranao Visual Arts',
    subtitle: 'Sarimanok, Naga, Pako Rabong, and Tugaya brassware',
    category: 'Okir & Craftsmanship',
    readTime: '5 min read',
    heroImage: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    heroAlt: 'Maranao antique brass kendi vessel and carved wood okir pako rabong scrollwork on deep maroon velvet',
    summary:
      'Okir is the visual grammar of the Maranao—a rhythmic dance of curling ferns, mythical serpents, and geometric symmetry carved into hardwood, cast in bronze, and woven in silk.',
    paragraphs: [
      'To look at Maranao art is to witness nature abstracted into living rhythm. Known as okir (or okkil), this centuries-old ornamental language avoids static realism in favor of flowing botanical curves and disciplined geometry in harmony with Islamic artistic sensibilities.',
      'Scholars and artisans distinguish two complementary traditions: okir a dato (sculptural, curvilinear motifs traditionally carved by men in wood and brass) and okir a bai (precise, rectilinear geometric patterns traditionally woven by women into textiles and mats).', // [verify with Maranao cultural bearers]
      'Signature motifs carry deep memory. Pako rabong depicts the unfolding young fern leaf symbolizing continuous growth; the naga evokes a protective sea-serpent wave; and the iconic Sarimanok—a radiant crest-bearing bird holding a fish—celebrates auspicious abundance and artistic mastery.',
      'In the lakeside town of Tugaya, master casters still use the lost-wax process to forge heavy brass kendi water vessels, betel-nut boxes (lutuan), and ceremonial urns (gadur) inlaid with silver and intricate okir filigree.'
    ],
    pullQuote: {
      text: 'Every curl of pako rabong remembers that life bends toward the sun without ever breaking its root.',
      attribution: 'Carvers of Tugaya, Lanao del Sur'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'UNESCO recognized Tugaya’s living craft traditions on its Register of Good Safeguarding Practices for safeguarding okir carving, brass casting, and backstrap weaving.'
    },
    inlineTerms: [
      { term: 'Okir', pronunciation: 'OH-keer', meaning: 'Traditional Maranao curvilinear carving and geometric design system.' },
      { term: 'Pako Rabong', pronunciation: 'PAH-koh rah-BONG', meaning: 'Growing fern motif symbolizing vitality and continuous renewal.' },
      { term: 'Sarimanok', pronunciation: 'sah-ree-mah-NOK', meaning: 'Mythic royal bird motif symbolizing good fortune and beauty.' }
    ],
    relatedProductIds: ['prod-6', 'prod-7', 'prod-8', 'prod-9'],
    interactiveType: 'okir-explorer',
    verificationNote: '[verify with Maranao cultural bearers] Verify motif sub-classifications across Tugaya carving guilds.'
  },
  {
    id: 'art-5',
    slug: 'architecture-torogan',
    chapterNumber: '05',
    title: 'Architecture: The Royal Torogan',
    subtitle: 'Monumental timber engineering and carved panolong beams',
    category: 'Architecture',
    readTime: '4 min read',
    heroImage: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg',
    heroAlt: 'Grand Maranao Torogan royal house with flared carved panolong beams in crimson and gold',
    summary:
      'Built without iron nails upon massive river boulders, the ancestral Torogan stands as both royal palace and earthquake-resilient communal hall.',
    paragraphs: [
      'Rising high above lakeside villages on whole tree-trunk columns, the Torogan—literally "a place for sleeping"—was the ancestral palace of a reigning Sultan or Datu and the civic gathering hall of the entire community. Only families of recognized royal status held the right to erect one.',
      'Its most unforgettable feature projects outward from beneath the floor: the panolong. These massive, wing-like wooden beams flare upward like ship prows, carved in deep okir relief with naga or pako rabong motifs and painted in royal crimson, antique gold, and deep green.', // [verify with Maranao cultural bearers]
      'Beneath the surface beauty lies brilliant indigenous engineering. Rather than sinking pillars deep into soil, builders rested the huge tukod posts atop flat river stones. During Mindanao earthquakes, the posts slide subtly across the stones, absorbing shock without snapping.',
      'Inside, the main hall remains open and undivided—illuminated by tall lattice windows and draped with embroidered lalansay canopies—while high beneath the steep roof sits the elevated lamin chamber reserved for royal daughters.'
    ],
    pullQuote: {
      text: 'The Torogan bows with the trembling earth because its pillars rest upon stone, just as a ruler rests upon community trust.',
      attribution: 'Maranao architectural heritage oral lore'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'The Kawayan Torogan in Marantao, Lanao del Sur—built in the 19th century—is recognized as a National Cultural Treasure of the Philippines.'
    },
    inlineTerms: [
      { term: 'Torogan', pronunciation: 'toh-roh-GAHN', meaning: 'Ancestral royal house and civic hall of a Maranao Sultan.' },
      { term: 'Panolong', pronunciation: 'pah-noh-LONG', meaning: 'Flared, carved floor-beam ends extending from the torogan facade.' },
      { term: 'Lamin', pronunciation: 'LAH-meen', meaning: 'Elevated private sanctuary chamber for royal princesses (potre).' }
    ],
    relatedProductIds: ['prod-8', 'prod-15', 'prod-16'],
    interactiveType: 'torogan-cutaway',
    verificationNote: '[verify with Maranao cultural bearers] Verify exact structural terminology for roof finials and beam joints.'
  },
  {
    id: 'art-6',
    slug: 'music-dance',
    chapterNumber: '06',
    title: 'Music and Dance: Kulintang and Singkil',
    subtitle: 'Shimmering bronze polyphony and the poise of royal bamboo steps',
    category: 'Music & Dance',
    readTime: '4 min read',
    heroImage: '/src/assets/images/kulintang_brass_ensemble_1795964814458.jpg',
    heroAlt: 'Maranao musicians playing an eight-gong kulintang ensemble and dabakan drum in warm candlelight',
    summary:
      'In Maranao courts and celebrations, bronze gongs speak in interwoven melodies while the royal Singkil dance embodies composure amid shifting bamboo.',
    paragraphs: [
      'Before a formal gathering begins, the resonant shimmer of the kulintang signals welcome. At the heart of the ensemble sits a horizontal row of eight graduated bossed brass gongs resting on a carved wooden frame (antang), struck with two light wooden mallets in brisk, interlocking melodies.',
      'Surrounding the kulintang are four companion instruments: the deep hanging agong gongs, the four-gong gandingan that speaks melodic phrases, the timekeeping babandir, and the hourglass-shaped dabakan drum carved from hardwood and topped with goatskin.', // [verify with Maranao cultural bearers]
      'From the Darangen epic springs the celebrated royal dance Singkil. Named after the silver or brass ankle bells (singkil) worn by the dancer, the piece portrays Princess Gandingan navigating falling trees and earth tremors in the forest—represented by crisscrossing bamboo poles clapped in accelerating rhythm.',
      'Unlike hasty spectacle, authentic Singkil highlights serenity: a dignified princess moving with calm precision and fluttering silk fans (apir), accompanied by a royal attendant bearing an ornate umbrella (payong a diyakatan).'
    ],
    pullQuote: {
      text: 'The gong does not shout over its neighbors; each bronze voice waits for the exact breath between beats.',
      attribution: 'Maranao kulintang master teaching'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'The kulintang is tuned by ear rather than a single standardized Western scale—every family heirloom set carries its own unique tonal "voice."'
    },
    inlineTerms: [
      { term: 'Kulintang', pronunciation: 'koo-leen-TAHNG', meaning: 'Row of eight graduated bossed brass gongs played melodically.' },
      { term: 'Dabakan', pronunciation: 'dah-BAH-kahn', meaning: 'Single-headed conical wooden drum providing rhythmic drive.' },
      { term: 'Singkil', pronunciation: 'seeng-KEEL', meaning: 'Royal Maranao dance inspired by the Darangen epic and ankle bells.' }
    ],
    relatedProductIds: ['prod-17', 'prod-9', 'prod-18'],
    interactiveType: 'kulintang-studio',
    verificationNote: '[verify with Maranao cultural bearers] Confirm traditional ensemble tuning names and ceremonial repertoire terms.'
  },
  {
    id: 'art-7',
    slug: 'literature-darangen',
    chapterNumber: '07',
    title: 'Literature and Oral Tradition: The Darangen',
    subtitle: 'Seventeen cycles of sung epic poetry recognized by UNESCO',
    category: 'Literature & Epics',
    readTime: '4 min read',
    heroImage: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
    heroAlt: 'Royal Maranao court setting recalling the court of Bembaran in the Darangen epic',
    summary:
      'Spanning over 72,000 lines across 17 cycles, the Darangen preserves pre-Islamic heroic memory, customary law, courtship poetry, and moral philosophy in chanted classical Maranao.',
    paragraphs: [
      'Before printing presses reached Mindanao, the Maranao carried an entire library in chanted verse. The Darangen—whose name means "to narrate in song"—is an ancient epic cycle recounting the noble kingdom of Bembaran and the adventures of Prince Bantugan and Princess Lawanen.',
      'More than heroic entertainment, the Darangen served as a living encyclopedia of ancestral etiquette, maritime navigation, diplomacy, and maratabat. Professional chanters (onor) memorized thousands of lines in an archaic, elevated register of Maranao, performing through long nights in the torogan.', // [verify with Maranao cultural bearers]
      'Alongside the grand epic, everyday Maranao wisdom thrives in proverbs (pananaroon) and lyrical love verses (tubad-tubad) exchanged during courtships and peace negotiations, where veiled metaphors protect both speaker and listener from harsh directness.',
      'In 2005, UNESCO proclaimed the Darangen Epic of the Maranao People a Masterpiece of the Oral and Intangible Heritage of Humanity, sparking renewed preservation by Maranao scholars and youth.'
    ],
    pullQuote: {
      text: 'A people who forget the song of Bembaran lose the compass by which their elders steered honor.',
      attribution: 'Reflection on the Darangen tradition'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'A complete performance of the full Darangen would take several consecutive nights; chanters traditionally open with invocations asking permission from elders and audiences.'
    },
    inlineTerms: [
      { term: 'Darangen', pronunciation: 'dah-RAH-nguhn', meaning: 'UNESCO-recognized classical Maranao chanted epic.' },
      { term: 'Onor', pronunciation: 'oh-NOR', meaning: 'Master chanter, musician, and keeper of oral tradition.' },
      { term: 'Pananaroon', pronunciation: 'pah-nah-nah-ROH-on', meaning: 'Traditional Maranao proverbs expressing wisdom and tact.' }
    ],
    relatedProductIds: ['prod-10', 'prod-19', 'prod-12'],
    interactiveType: 'darangen-reader',
    verificationNote: '[verify with Maranao cultural bearers] Verify orthography of classical Darangen verse excerpts with Maranao linguists.'
  },
  {
    id: 'art-8',
    slug: 'food-hospitality',
    chapterNumber: '08',
    title: 'Food and Hospitality: Flavors of Ranao',
    subtitle: 'Piaparan, palapa, pastil, and the warmth of the dulang',
    category: 'Culinary & Hospitality',
    readTime: '4 min read',
    heroImage: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    heroAlt: 'Traditional brass vessels reflecting Maranao ceremonial dining and dulang hospitality',
    summary:
      'Maranao cuisine balances fragrant turmeric, toasted coconut, and fiery sakurab—served on brass dulang platters where honoring guests is both cultural duty and Islamic virtue.',
    paragraphs: [
      'To enter a Maranao home is to be greeted with abundance before a question is even asked. Hospitality is woven into both ancestral adat and Islamic teaching, which honors the guest as a blessing brought into the household.',
      'At the center of festive dining stands the dulang—a large hammered brass tray set upon a pedestal, heaped with yellow turmeric rice (kuning) and surrounded by aromatic dishes. Every table features palapa, the beloved condiment pounded from white native scallions (sakurab), ginger, turmeric, and bird’s-eye chilies.', // [verify with Maranao cultural bearers]
      'Signature dishes include piaparan—chicken or Lake Lanao fish simmered in rich coconut milk and toasted grated coconut tinted golden with kalawag (turmeric)—as well as pastil, steamed rice topped with savory shredded fish or chicken wrapped neatly in banana leaves.',
      'Sweet delicacies such as dodol, browa, and tiyatag accompany strong highland coffee during weddings and Eid celebrations, reminding guests that sweetness shared multiplies community kinship.'
    ],
    pullQuote: {
      text: 'No home in Ranao is too small when a plate of kuning and palapa is placed between friends.',
      attribution: 'Maranao table saying'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'Sakurab—the crisp white native scallion grown in Lanao’s volcanic soil—gives authentic Maranao palapa its unmistakable aroma that ordinary spring onions cannot replicate.'
    },
    inlineTerms: [
      { term: 'Palapa', pronunciation: 'pah-LAH-pah', meaning: 'Signature Maranao condiment of sakurab, ginger, and chili.' },
      { term: 'Piaparan', pronunciation: 'pyah-pah-RAHN', meaning: 'Coconut and turmeric-braised Maranao dish topped with toasted coconut.' },
      { term: 'Dulang', pronunciation: 'doo-LAHNG', meaning: 'Ceremonial brass tray used to serve communal feasts.' }
    ],
    relatedProductIds: ['prod-14', 'prod-16', 'prod-20'],
    verificationNote: '[verify with Maranao cultural bearers] Confirm regional spellings of traditional delicacies across Lanao municipalities.'
  },
  {
    id: 'art-9',
    slug: 'faith-values',
    chapterNumber: '09',
    title: 'Faith and Values: Islam, Maratabat, and Honor',
    subtitle: 'Devotion, modesty, kinship, and dignity in daily life',
    category: 'Faith & Values',
    readTime: '4 min read',
    heroImage: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    heroAlt: 'Pure alcohol-free halal attar bottle with warm candlelight evoking prayerful serenity',
    summary:
      'Islamic devotion shapes the rhythm of Maranao life—from the five daily prayers and halal purity to maratabat, the deeply held sense of collective dignity and responsibility.',
    paragraphs: [
      'Across Lanao del Sur, the call to prayer echoes gently over the waters of the lake, anchoring daily life in remembrance of Allah. For the Maranao, Islam is not a separate compartment of identity; it informs greetings (Assalamu Alaikum), generosity (sadaqah), modest dress, and pure halal living.',
      'Often misunderstood by outsiders, the Maranao concept of maratabat refers to personal and familial honor, self-respect, and moral accountability. At its highest expression, maratabat compels a person to keep promises, defend the vulnerable, speak politely, and uphold the good name of one’s ancestors.', // [verify with Maranao cultural bearers]
      'Alongside maratabat stand kapamagadata (mutual respect across generations) and kanggiginawa (deep kinship and reconciliation). Elders resolve disputes through dialogue and shared meals (kandori) rather than prolonged estrangement.',
      'In keeping with these values, Potre Maamor crafts only modest attire and 100% halal, alcohol-free attars and botanical soaps—honoring purity in every detail.'
    ],
    pullQuote: {
      text: 'Dignity is guarded not by pride, but by humility before God and gentleness toward one’s kin.',
      attribution: 'Maranao ethical counsel'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'Alcohol-free botanical attars (perfumed oils) are deeply treasured in Muslim communities across Mindanao for daily prayer and Friday Jumu’ah gatherings.'
    },
    inlineTerms: [
      { term: 'Maratabat', pronunciation: 'mah-rah-tah-BAHT', meaning: 'Collective family honor, self-dignity, and moral duty.' },
      { term: 'Kandori', pronunciation: 'kahn-DOH-ree', meaning: 'Thanksgiving communal meal accompanied by prayer.' },
      { term: 'Kapamagadata', pronunciation: 'kah-pah-mah-gah-DAH-tah', meaning: 'Mutual respect and courtesy between elders and youth.' }
    ],
    relatedProductIds: ['prod-11', 'prod-12', 'prod-13', 'prod-3'],
    verificationNote: '[verify with Maranao cultural bearers] Review religious-cultural phrasing with local ulama and elders.'
  },
  {
    id: 'art-10',
    slug: 'living-culture-today',
    chapterNumber: '10',
    title: 'Living Culture Today: Resilience and the Youth',
    subtitle: 'Marawi rebuilding, Tugaya workshops, and the global diaspora',
    category: 'Living Heritage',
    readTime: '4 min read',
    heroImage: '/src/assets/images/kulintang_brass_ensemble_1795964814458.jpg',
    heroAlt: 'Intergenerational Maranao musicians preserving kulintang heritage together',
    summary:
      'Far from a museum relic, Maranao culture breathes today in rebuilt Marawi neighborhoods, lakeside weaving looms, university cultural circles, and diaspora households worldwide.',
    paragraphs: [
      'History has tested the Maranao repeatedly—most recently during the 2017 siege of Marawi, which displaced hundreds of thousands and scarred historic neighborhoods. Yet true to centuries of resilience, families rebuilt community schools, libraries, and weaving cooperatives from the ground up.',
      'In lakeside municipalities such as Tugaya, Marantao, and Lumbayanague, master artisans work side by side with grandchildren—passing down backstrap weaving, brass casting, and wood carving so these livelihoods sustain dignified local incomes.', // [verify with Maranao cultural bearers]
      'Meanwhile, a new generation of Maranao youth in Manila, Cebu, Davao, and across the global diaspora are reclaiming their language, wearing handwoven landap to graduations and weddings, recording digital Darangen archives, and teaching kulintang to wider Filipino audiences.',
      'Potre Maamor exists to walk beside these keepers of living culture: telling their stories faithfully first, and connecting mindful patrons directly to authentic Maranao hands.'
    ],
    pullQuote: {
      text: 'Even when walls fall, a people who carry their songs, looms, and prayers in their hearts can rebuild a city anywhere.',
      attribution: 'Marawi cultural rebuilding reflection'
    },
    didYouKnow: {
      title: 'Did You Know?',
      fact: 'Young Maranao designers today pair traditional handwoven langkit panels with contemporary modest silhouettes, bringing ancestral textiles onto global graduation stages and galleries.'
    },
    inlineTerms: [
      { term: 'Tugaya', pronunciation: 'too-GAH-yah', meaning: 'Historic lakeside artisan town renowned as the craft heart of Lanao.' },
      { term: 'Pusaka', pronunciation: 'poo-SAH-kah', meaning: 'Cherished ancestral heirloom passed lovingly across generations.' },
      { term: 'Bangsa', pronunciation: 'BAHNG-sah', meaning: 'Nation, people, or shared heritage community.' }
    ],
    relatedProductIds: ['prod-19', 'prod-20', 'prod-5'],
    verificationNote: '[verify with Maranao cultural bearers] Invite contemporary Marawi youth collectives to co-author future updates.'
  }
];
