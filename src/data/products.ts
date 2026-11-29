import { Product } from '../types/heritage';

export const PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    slug: 'royal-crimson-malong-a-landap',
    name: 'Royal Crimson Malong a Landap',
    category: 'Clothing',
    pricePhp: 6850,
    image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
    svgMotif: 'malong',
    alt: 'Handwoven royal crimson Maranao malong a landap with antique gold, teal, and purple langkit bands',
    shortLine: 'Handwoven crimson silk-cotton malong joined with traditional langkit tapestry panels.',
    badge: 'Artisan Heirloom',
    artisanOrigin: 'Lumbayanague, Lanao del Sur',
    artisanCredit: 'Handwoven by Baicon & Lumbayanague Women Weavers Guild',
    variants: [
      { label: 'Weave Accent', options: ['Crimson & Antique Gold', 'Maroon & Teal Langkit', 'Royal Purple & Gold'] },
      { label: 'Length', options: ['Standard Ceremonial (175 cm)', 'Tall Drape (190 cm)'] }
    ],
    culturalStory:
      'Reserved traditionally for celebrations, weddings (kakawing), and royal audiences, the malong a landap unites a radiant solid cloth body with hand-loomed langkit strips sewn along its vertical and horizontal seams.',
    motifMeaning:
      'Diamond matao-a-laod patterns inside the langkit symbolize cosmic harmony, while crimson speaks of courage, dignity, and celebration.',
    careInstructions: 'Gentle hand wash in cool water with mild soap; shade dry flat and steam on low heat.',
    cultureSlug: 'traditional-clothing',
    cultureLinkLabel: 'Learn more about Landap & Malong',
    inStock: true
  },
  {
    id: 'prod-2',
    slug: 'maratabat-silk-kombong-veil',
    name: 'Maratabat Silk-Blend Kombong Veil',
    category: 'Clothing',
    pricePhp: 1450,
    image: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
    svgMotif: 'malong',
    alt: 'Modest royal crimson silk-blend Maranao kombong veil with gold embroidery trim',
    shortLine: 'Breathable crimson silk-modal headscarf finished with delicate gold okir edging.',
    badge: 'Modest Wear',
    artisanOrigin: 'Marawi City, Lanao del Sur',
    artisanCredit: 'Finished by Marawi Modest Embroidery Cooperative',
    variants: [
      { label: 'Shade', options: ['Royal Crimson', 'Deep Maroon', 'Pearl Ivory', 'Antique Gold'] },
      { label: 'Drape Size', options: ['200 x 75 cm'] }
    ],
    culturalStory:
      'The kombong embodies Maranao Islamic modesty and royal poise—worn lightly over the crown and shoulders during prayers, weddings, and daily gatherings.',
    motifMeaning:
      'Fine gold pako rabong hem stitching honors graceful growth and serene modesty.',
    careInstructions: 'Hand rinse in cool water; air dry and lightly press with protective cloth.',
    cultureSlug: 'traditional-clothing',
    cultureLinkLabel: 'Learn more about Kombong & Modesty',
    inStock: true
  },
  {
    id: 'prod-3',
    slug: 'datu-langkit-tubao-headwrap',
    name: 'Datu Woven Tubao Headwrap',
    category: 'Clothing',
    pricePhp: 1650,
    image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
    svgMotif: 'malong',
    alt: 'Traditional square woven Maranao tubao cloth in deep maroon and gold threads',
    shortLine: 'Crisp hand-loomed square tubao worn folded as formal men’s headgear or neck sash.',
    artisanOrigin: 'Marantao, Lanao del Sur',
    artisanCredit: 'Woven by Marantao Heritage Loom Collective',
    variants: [
      { label: 'Colorway', options: ['Maroon & Gold', 'Teal & Obsidian', 'Ivory & Crimson'] }
    ],
    culturalStory:
      'Folded smartly around the head by elders, grooms, and young Maranao men at ceremonies, the tubao signals respect for ancestral adat and readiness to serve the community.',
    motifMeaning:
      'Interlocking checkered geometric lines reflect the Pat a Pangampong federated domains.',
    careInstructions: 'Spot clean or cold hand wash; iron slightly damp to preserve crisp folds.',
    cultureSlug: 'traditional-clothing',
    cultureLinkLabel: 'Learn more about Traditional Clothing',
    inStock: true
  },
  {
    id: 'prod-4',
    slug: 'potre-velvet-aribang-blouse',
    name: 'Potre Gold-Embroidered Velvet Ariwang',
    category: 'Clothing',
    pricePhp: 5400,
    image: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
    svgMotif: 'malong',
    alt: 'Long-sleeved royal crimson velvet Maranao blouse embroidered with antique gold okir motifs',
    shortLine: 'Modest long-sleeved crimson velvet royal blouse tailored with gold-thread okir collar.',
    badge: 'Signature Piece',
    artisanOrigin: 'Marawi City, Lanao del Sur',
    artisanCredit: 'Tailored by Atelier Potre & Marawi Master Embroiderers',
    variants: [
      { label: 'Size', options: ['S', 'M', 'L', 'XL', '2XL'] },
      { label: 'Velvet Tone', options: ['Royal Crimson', 'Deep Maroon'] }
    ],
    culturalStory:
      'Inspired by ceremonial court attire worn by Maranao princesses, this modest tailored blouse pairs comfortably with any malong a landap or pleated long skirt.',
    motifMeaning:
      'Curling gold-thread pako rabong framing the neckline echoes the carved arches of a royal lamin.',
    careInstructions: 'Dry clean recommended to protect velvet pile and metallic embroidery.',
    cultureSlug: 'royalty-structure',
    cultureLinkLabel: 'Learn more about Royal Attire & Potre',
    inStock: true
  },
  {
    id: 'prod-5',
    slug: 'sultan-ceremonial-barong-jacket',
    name: 'Sultan Ceremonial Langkit Jacket',
    category: 'Clothing',
    pricePhp: 5900,
    image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
    svgMotif: 'malong',
    alt: 'Men’s tailored deep maroon ceremonial jacket accented with handwoven langkit cuffs',
    shortLine: 'Structured mandarin-collar men’s coat accented with authentic woven langkit cuffs and placket.',
    artisanOrigin: 'Iligan & Marawi Guilds',
    artisanCredit: 'Sewn with handwoven Marantao langkit panels',
    variants: [
      { label: 'Size', options: ['S', 'M', 'L', 'XL'] },
      { label: 'Tone', options: ['Deep Maroon', 'Midnight Charcoal'] }
    ],
    culturalStory:
      'Designed for Eid celebrations, weddings, and cultural graduations, allowing Maranao men and heritage allies to wear woven langkit with dignity in modern halls.',
    motifMeaning:
      'Vertical langkit bands align posture with ancestral taritib—balance, calm, and accountability.',
    careInstructions: 'Dry clean or gentle steam only.',
    cultureSlug: 'living-culture-today',
    cultureLinkLabel: 'Learn more about Living Culture Today',
    inStock: true
  },
  {
    id: 'prod-6',
    slug: 'tugaya-brass-kendi-vessel',
    name: 'Tugaya Hand-Cast Brass Kendi',
    category: 'Arts',
    pricePhp: 4600,
    image: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    svgMotif: 'okir',
    alt: 'Hand-cast Maranao antique bronze brass kendi vessel with bird finial and engraved okir bands',
    shortLine: 'Lost-wax cast ceremonial brass ewer engraved with curling okir bands and finial crest.',
    badge: 'Tugaya Craft',
    artisanOrigin: 'Tugaya, Lanao del Sur',
    artisanCredit: 'Forged by Ustadh Macmod Brassworks Family, Tugaya',
    variants: [
      { label: 'Finish', options: ['Antique Bronze Patina', 'Burnished Gold Brass'] }
    ],
    culturalStory:
      'For generations, Tugaya’s riverside foundries have shaped molten brass in handmade clay molds using the ancient lost-wax method, producing vessels gifted at weddings and royal receptions.',
    motifMeaning:
      'The spouted kendi embodies generous hospitality—the cleansing of hands before breaking bread together.',
    careInstructions: 'Wipe with soft dry cotton; polish lightly with natural lemon-ash paste if bright shine is desired.',
    cultureSlug: 'okir-arts',
    cultureLinkLabel: 'Learn more about Okir & Brassware',
    inStock: true
  },
  {
    id: 'prod-7',
    slug: 'pako-rabong-carved-wall-relief',
    name: 'Pako Rabong Hardwood Okir Panel',
    category: 'Arts',
    pricePhp: 4200,
    image: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    svgMotif: 'okir',
    alt: 'Hand-carved Philippine hardwood wall panel showing curling pako rabong okir scrollwork',
    shortLine: 'Hand-chiseled Philippine hardwood wall sculpture celebrating curling fern okir relief.',
    artisanOrigin: 'Tugaya, Lanao del Sur',
    artisanCredit: 'Carved by Master Woodcarver Mamao & Apprentices',
    variants: [
      { label: 'Dimensions', options: ['45 x 22 cm', '65 x 30 cm'] },
      { label: 'Stain', options: ['Natural Walnut & Gold', 'Crimson & Antique Gold'] }
    ],
    culturalStory:
      'Carved entirely by hand with curved chisels without templates, each relief follows the rhythmic pulse of okir a dato taught orally from master to apprentice.',
    motifMeaning:
      'Pako rabong—the unfolding fern frond—reminds households to keep growing upward even after hardship.',
    careInstructions: 'Dust gently with a soft brush; keep away from direct prolonged dampness.',
    cultureSlug: 'okir-arts',
    cultureLinkLabel: 'Learn more about Okir Motifs',
    inStock: true
  },
  {
    id: 'prod-8',
    slug: 'sarimanok-heritage-brass-sculpture',
    name: 'Sarimanok Crest Brass Sculpture',
    category: 'Arts',
    pricePhp: 7200,
    image: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    svgMotif: 'sarimanok',
    alt: 'Sculpted brass Sarimanok figure with multi-layered okir tail plumes on carved hardwood base',
    shortLine: 'Collector-grade cast brass Sarimanok resting on a carved narra base.',
    badge: 'Collector Piece',
    artisanOrigin: 'Tugaya, Lanao del Sur',
    artisanCredit: 'Cast & inlaid by Tugaya Artisan Cooperative',
    variants: [
      { label: 'Height', options: ['28 cm Table Piece', '40 cm Gallery Edition'] }
    ],
    culturalStory:
      'Inspired by the legendary bird of Lake Lanao lore and the courtly splendor of Bembaran, the Sarimanok appears above royal banners and ancestral halls as an emblem of cultural artistry.',
    motifMeaning:
      'Plumed okir tail feathers and the fish held in its beak signify auspicious fortune, eloquence, and generosity.',
    careInstructions: 'Dust with microfiber cloth; avoid abrasive chemical polishes.',
    cultureSlug: 'okir-arts',
    cultureLinkLabel: 'Learn more about the Sarimanok',
    inStock: true
  },
  {
    id: 'prod-9',
    slug: 'inlaid-brass-lutuan-heirloom-box',
    name: 'Inlaid Brass Lutuan Keepsake Box',
    category: 'Arts',
    pricePhp: 3850,
    image: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    svgMotif: 'okir',
    alt: 'Rectangular Maranao brass keepsake box featuring geometric silver-tone okir inlay',
    shortLine: 'Compartmented heirloom brass box inspired by traditional Maranao betel-nut chests.',
    artisanOrigin: 'Tugaya, Lanao del Sur',
    artisanCredit: 'Inlaid by Salipada Family Brass Workshop',
    variants: [
      { label: 'Inlay Style', options: ['Geometric Obid-Obid', 'Floral Okir'] }
    ],
    culturalStory:
      'Historically presented as welcome containers for betel-nut offerings (mama), the lutuan now serves gracefully as a treasury for jewelry, prayer beads, or keepsake letters.',
    motifMeaning:
      'Symmetrical silver-toned inlay lines embody social harmony and dignified hospitality.',
    careInstructions: 'Store dry; wipe with soft cotton cloth.',
    cultureSlug: 'okir-arts',
    cultureLinkLabel: 'Learn more about Tugaya Brassware',
    inStock: true
  },
  {
    id: 'prod-10',
    slug: 'ranao-gold-leaf-giclee-print',
    name: 'Ranao Royal Court Gold-Accented Art Print',
    category: 'Arts',
    pricePhp: 1950,
    image: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg',
    svgMotif: 'torogan',
    alt: 'Museum archival art print depicting a Lake Lanao torogan beneath golden highland mist',
    shortLine: 'Archival cotton-rag giclée print celebrating the Lake Lanao Torogan at dawn.',
    artisanOrigin: 'Marawi & Davao Visual Collective',
    artisanCredit: 'Illustrated by Maranao heritage visual artists',
    variants: [
      { label: 'Framing', options: ['Unframed Print (A3)', 'Antique Gold Frame (A3)'] }
    ],
    culturalStory:
      'Created by contemporary Maranao illustrators documenting ancestral lakeside architecture for homes, classrooms, and diaspora walls.',
    motifMeaning:
      'The elevated Torogan overlooking Ranao affirms enduring roots across generations.',
    careInstructions: 'Display out of harsh direct midday sunlight.',
    cultureSlug: 'architecture-torogan',
    cultureLinkLabel: 'Learn more about the Torogan',
    inStock: true
  },
  {
    id: 'prod-11',
    slug: 'potre-oud-sampaguita-halal-attar',
    name: 'Potre Oud & Sampaguita Halal Attar (12 ml)',
    category: 'Perfume & Attar',
    pricePhp: 1250,
    image: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    svgMotif: 'attar',
    alt: 'Faceted glass halal attar bottle with engraved antique brass cap and crimson tassel',
    shortLine: '100% alcohol-free pure oil perfume blending highland agarwood, white jasmine, and sandalwood.',
    badge: 'Halal · Alcohol-Free',
    halalCertified: true,
    artisanOrigin: 'Marawi City Botanical Apothecary',
    artisanCredit: 'Hand-blended by Maranao Halal Perfumers',
    variants: [
      { label: 'Bottle Size', options: ['12 ml Roll-On / Dipper', '24 ml Palace Flacon'] }
    ],
    culturalStory:
      'Crafted without a single drop of alcohol for daily prayer, Friday Jumu’ah, and special occasions—honoring Islamic purity and royal elegance.',
    motifMeaning:
      'Crimson silk tassel and okir-engraved brass stopper recall palace incense burners and woven finery.',
    careInstructions: 'Dab gently on pulse points or garment collars; store away from heat.',
    cultureSlug: 'faith-values',
    cultureLinkLabel: 'Learn more about Faith & Purity',
    inStock: true
  },
  {
    id: 'prod-12',
    slug: 'lamin-rose-amber-halal-attar',
    name: 'Lamin Velvet Rose & Amber Attar (12 ml)',
    category: 'Perfume & Attar',
    pricePhp: 1180,
    image: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    svgMotif: 'attar',
    alt: 'Amber glass alcohol-free attar perfume oil with Damask rose and warm resin notes',
    shortLine: 'Warm alcohol-free botanical oil of Damask rose, golden amber resin, and sweet musk.',
    badge: 'Halal · Alcohol-Free',
    halalCertified: true,
    artisanOrigin: 'Marawi City Botanical Apothecary',
    artisanCredit: 'Formulated in small batches in Lanao del Sur',
    variants: [
      { label: 'Bottle Size', options: ['12 ml Flacon', '6 ml Travel Vial'] }
    ],
    culturalStory:
      'Named after the serene elevated lamin chamber where royal daughters perfected their arts, this comforting floral-amber oil lingers softly from dawn prayer to evening tea.',
    motifMeaning:
      'Warm rosewood and amber reflect candlelight inside a carved wooden palace hall.',
    careInstructions: 'Keep capped tightly in a cool drawer.',
    cultureSlug: 'royalty-structure',
    cultureLinkLabel: 'Learn more about the Lamin',
    inStock: true
  },
  {
    id: 'prod-13',
    slug: 'ranao-mist-white-musk-attar',
    name: 'Ranao Mist White Musk & Citrus Attar',
    category: 'Perfume & Attar',
    pricePhp: 1050,
    image: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    svgMotif: 'attar',
    alt: 'Clear faceted halal oil perfume bottle inspired by crisp Lake Lanao morning air',
    shortLine: 'Clean, alcohol-free highland bergamot, green leaf, and pure white musk oil.',
    badge: 'Halal · Alcohol-Free',
    halalCertified: true,
    artisanOrigin: 'Iligan & Marawi Guilds',
    artisanCredit: 'Blended by Ranao Botanical Studio',
    variants: [
      { label: 'Bottle Size', options: ['12 ml Flacon'] }
    ],
    culturalStory:
      'Inspired by cool mist rising off Lake Lanao after Fajr dawn prayer—gentle, uplifting, and universally wearable for men and women.',
    motifMeaning:
      'Pure aquatic-botanical clarity honors cleanliness (taharah) in everyday Maranao life.',
    careInstructions: 'Apply sparingly to wrists and behind ears.',
    cultureSlug: 'faith-values',
    cultureLinkLabel: 'Learn more about Maranao Values',
    inStock: true
  },
  {
    id: 'prod-14',
    slug: 'kalawag-turmeric-honey-halal-soap',
    name: 'Kalawag Turmeric & Raw Honey Halal Soap',
    category: 'Handmade Soap',
    pricePhp: 380,
    image: '/src/assets/images/okir_brass_carving_1795964813451.jpg',
    svgMotif: 'soap',
    alt: 'Golden artisanal bar soap embossed with okir motif made from turmeric and coconut oil',
    shortLine: 'Cold-processed virgin coconut oil bar enriched with Lanao kalawag turmeric and wild honey.',
    badge: 'Halal Botanical',
    halalCertified: true,
    artisanOrigin: 'Lanao del Sur Women’s Cooperative',
    artisanCredit: 'Hand-poured by Ranao Botanical Women’s Guild',
    variants: [
      { label: 'Pack', options: ['Single Bar (120g)', 'Trio Gift Sleeve (3 x 120g)'] }
    ],
    culturalStory:
      'Celebrated in both Maranao kitchens and traditional bridal care rituals, golden kalawag (turmeric) nourishes skin naturally using 100% plant-based halal oils.',
    motifMeaning:
      'Embossed pako rabong surface relief turns daily bathing into a quiet encounter with heritage.',
    careInstructions: 'Rest on a well-drained wooden dish between uses.',
    cultureSlug: 'food-hospitality',
    cultureLinkLabel: 'Learn more about Kalawag & Traditions',
    inStock: true
  },
  {
    id: 'prod-15',
    slug: 'oud-black-seed-palace-soap',
    name: 'Habbatus Sauda & Oud Halal Cleansing Bar',
    category: 'Handmade Soap',
    pricePhp: 420,
    image: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    svgMotif: 'soap',
    alt: 'Deep maroon-ochre artisanal soap bar infused with black seed oil and cedar oud',
    shortLine: 'Pure botanical black seed (habbatus sauda), shea, and warm oud oil soap bar.',
    badge: 'Halal Botanical',
    halalCertified: true,
    artisanOrigin: 'Marawi City, Lanao del Sur',
    artisanCredit: 'Crafted by Ranao Botanical Women’s Guild',
    variants: [
      { label: 'Pack', options: ['Single Bar (120g)', 'Duo Box (2 x 120g)'] }
    ],
    culturalStory:
      'Formulated around prophetic botanicals treasured in Maranao households—zero tallow, zero sulfates, zero alcohol.',
    motifMeaning:
      'Deep terracotta-crimson mineral clay celebrates the earth of Lake Lanao’s rim.',
    careInstructions: 'Keep dry between uses.',
    cultureSlug: 'faith-values',
    cultureLinkLabel: 'Learn more about Halal Traditions',
    inStock: true
  },
  {
    id: 'prod-16',
    slug: 'langkit-woven-table-runner',
    name: 'Handwoven Langkit Ceremonial Table Runner',
    category: 'Home Decor',
    pricePhp: 2850,
    image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
    svgMotif: 'malong',
    alt: 'Handwoven Maranao table runner in crimson, antique gold, teal, and purple geometric motifs',
    shortLine: 'Loom-woven ceremonial table runner bringing the warmth of the dulang table home.',
    artisanOrigin: 'Lumbayanague, Lanao del Sur',
    artisanCredit: 'Woven by Lumbayanague Backstrap Loom Artisans',
    variants: [
      { label: 'Length', options: ['180 cm (6-Seater)', '240 cm (8-Seater)'] }
    ],
    culturalStory:
      'Brings the dignity of a festive Maranao dulang banquet to family dinners, Ramadan iftar tables, and cultural events.',
    motifMeaning:
      'Alternating teal, purple, and antique gold threads represent abundance shared among guests.',
    careInstructions: 'Spot clean or gentle cold soak; dry flat.',
    cultureSlug: 'food-hospitality',
    cultureLinkLabel: 'Learn more about Maranao Hospitality',
    inStock: true
  },
  {
    id: 'prod-17',
    slug: 'lalansay-okir-velvet-cushion-pair',
    name: 'Lalansay Embroidered Cushion Covers (Pair)',
    category: 'Home Decor',
    pricePhp: 2400,
    image: '/src/assets/images/kulintang_brass_ensemble_1795964814458.jpg',
    svgMotif: 'torogan',
    alt: 'Pair of deep maroon and crimson velvet cushion covers embroidered with gold okir borders',
    shortLine: 'Rich crimson velvet cushion covers inspired by royal Torogan canopy hangings.',
    artisanOrigin: 'Marawi City, Lanao del Sur',
    artisanCredit: 'Embroidered by Potre Maamor Partner Studio',
    variants: [
      { label: 'Color', options: ['Crimson & Antique Gold', 'Deep Maroon & Gold'] }
    ],
    culturalStory:
      'Echoing the ceremonial lalansay banners draped across ancestral Torogan interiors to welcome honored guests.',
    motifMeaning:
      'Corner okir medallions anchor living rooms with warmth and quiet dignity.',
    careInstructions: 'Hand wash inside out in cold water.',
    cultureSlug: 'architecture-torogan',
    cultureLinkLabel: 'Learn more about Torogan Interiors',
    inStock: true
  },
  {
    id: 'prod-18',
    slug: 'carved-panolong-bookends-pair',
    name: 'Carved Panolong Hardwood Bookends',
    category: 'Home Decor',
    pricePhp: 3100,
    image: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg',
    svgMotif: 'torogan',
    alt: 'Pair of miniature hand-carved wooden panolong bookends painted in crimson and gold',
    shortLine: 'Weighted hardwood bookends sculpted after the flared panolong beams of the Torogan.',
    artisanOrigin: 'Tugaya, Lanao del Sur',
    artisanCredit: 'Carved by Tugaya Master Woodworkers',
    variants: [
      { label: 'Finish', options: ['Polished Natural Wood', 'Crimson & Gold Accent'] }
    ],
    culturalStory:
      'Designed for scholars, teachers, and home libraries to keep books of history and faith framed by Maranao architectural genius.',
    motifMeaning:
      'Each flared prow symbolizes steady protection over wisdom and household learning.',
    careInstructions: 'Wipe with dry cloth.',
    cultureSlug: 'architecture-torogan',
    cultureLinkLabel: 'Learn more about Panolong Beams',
    inStock: true
  },
  {
    id: 'prod-19',
    slug: 'heritage-gift-box-curated',
    name: 'The Heritage Gift Box',
    category: 'Gifts & Bundles',
    pricePhp: 3450,
    image: '/src/assets/images/halal_attar_perfume_1795964814181.jpg',
    svgMotif: 'bundle',
    alt: 'Curated Potre Maamor keepsake box holding halal attar, turmeric soap, tubao, and illustrated story booklet',
    shortLine: 'Curated cultural keepsake box: Halal Attar (12 ml), Kalawag Soap, Woven Tubao & Story Guide.',
    badge: 'Gift Favorite',
    halalCertified: true,
    artisanOrigin: 'Lanao del Sur Partner Cooperatives',
    artisanCredit: 'Assembled across Tugaya, Marawi & Marantao artisans',
    variants: [
      { label: 'Scarf Selection', options: ['Tubao Headwrap', 'Silk-Blend Kombong'] }
    ],
    culturalStory:
      'Built specifically for meaningful gifting—Eid, weddings, graduations, balikbayan welcome gifts, and educator appreciation—complete with a printed 24-page Maranao story booklet.',
    motifMeaning:
      'Unites sensory halal purity, handwoven textile craft, and oral storytelling in one heirloom box.',
    careInstructions: 'Presented in a reusable okir-stamped rigid keepsake box.',
    cultureSlug: 'living-culture-today',
    cultureLinkLabel: 'Learn more about Maranao Gifting & Culture',
    inStock: true
  },
  {
    id: 'prod-20',
    slug: 'the-royal-set-complete-pusaka',
    name: 'The Royal Set (Pusaka Ensemble)',
    category: 'Gifts & Bundles',
    pricePhp: 12900,
    image: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
    svgMotif: 'bundle',
    alt: 'Complete Maranao royal attire and heirloom bundle including crimson landap malong, embroidered kombong, attar, and brass piece',
    shortLine: 'Complete ceremonial heirloom ensemble: Crimson Malong a Landap, Kombong, Potre Oud Attar & Brass Kendi.',
    badge: 'Royal Bundle · Save ₱1,250',
    halalCertified: true,
    artisanOrigin: 'Lumbayanague, Marawi & Tugaya, Lanao del Sur',
    artisanCredit: 'Co-created by 4 partner Maranao artisan families',
    variants: [
      { label: 'Landap Palette', options: ['Royal Crimson & Gold', 'Deep Maroon & Teal'] }
    ],
    culturalStory:
      'Our flagship tribute to Maranao pusaka (ancestral heirloom) traditions—pairing wearable handwoven regalia with Tugaya metalwork and halal botanical fragrance.',
    motifMeaning:
      'Every element speaks together: woven landap community, modest kombong grace, and Tugaya brass endurance.',
    careInstructions: 'Includes individual textile garment bag and brass care card.',
    cultureSlug: 'royalty-structure',
    cultureLinkLabel: 'Learn more about Royal Heritage',
    inStock: true
  }
];
