import { LanguageCode } from '../types/heritage';

export interface UiCopy {
  announcement: string;
  nav: {
    culture: string;
    learn: string;
    gallery: string;
    shop: string;
    about: string;
    bag: string;
  };
  hero: {
    kicker: string;
    headline: string;
    subline: string;
    primaryCta: string;
    secondaryCta: string;
  };
  home: {
    whoTitle: string;
    whoSubtitle: string;
    highlightsTitle: string;
    featuredStoryLabel: string;
    symbolTitle: string;
    collectionTitle: string;
    newsletterTitle: string;
    newsletterSub: string;
  };
  labels: {
    lightTheme: string;
    darkTheme: string;
    readStory: string;
    bringHome: string;
    addToBag: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, UiCopy> = {
  en: {
    announcement: 'Free Philippine shipping on heritage orders over ₱3,500 · Free Maranao Culture Guide available below',
    nav: {
      culture: 'Culture',
      learn: 'Learn',
      gallery: 'Gallery',
      shop: 'Shop',
      about: 'About',
      bag: 'Bag',
    },
    hero: {
      kicker: 'People of the Lake · Lanao del Sur',
      headline: 'Discover the Maranao: People of the Lake',
      subline: 'Wear the Heritage. Know the Story. Enter a living tradition of Lake Lanao royalty, Islamic honor, handwoven landap, and carved okir artistry.',
      primaryCta: 'Begin the Journey',
      secondaryCta: 'Explore the Collection',
    },
    home: {
      whoTitle: 'Who Are the Maranao?',
      whoSubtitle: 'Guardians of Ranao, the sacred alpine lake of Mindanao',
      highlightsTitle: 'Pillars of Maranao Heritage',
      featuredStoryLabel: 'Featured Story of the Month',
      symbolTitle: 'Symbol of the Day',
      collectionTitle: 'The Heritage Collection',
      newsletterTitle: 'Receive One Maranao Story Every Week',
      newsletterSub: 'Join readers, educators, and diaspora families receiving weekly notes on Lake Lanao history, okir symbolism, and living artisans.',
    },
    labels: {
      lightTheme: 'Ivory',
      darkTheme: 'Royal Dark',
      readStory: 'Read Chapter',
      bringHome: 'Bring This Heritage Home',
      addToBag: 'Add to Bag',
    },
  },
  fil: {
    announcement: 'Libreng pagpapadala sa Pilipinas para sa order na higit ₱3,500 · Libreng Gabay sa Kulturang Maranao',
    nav: {
      culture: 'Kultura',
      learn: 'Matuto',
      gallery: 'Galeriya',
      shop: 'Tindahan',
      about: 'Tungkol',
      bag: 'Bag',
    },
    hero: {
      kicker: 'Mga Tao ng Lawa · Lanao del Sur',
      headline: 'Tuklasin ang Maranao: Mga Tao ng Lawa',
      subline: 'Isuot ang Pamana. Alamin ang Kuwento. Kilalanin ang marangal na kasaysayan ng Lawa ng Lanao, sining ng okir, at habing landap.',
      primaryCta: 'Simulan ang Paglalakbay',
      secondaryCta: 'Tuklasin ang Koleksyon',
    },
    home: {
      whoTitle: 'Sino ang mga Maranao?',
      whoSubtitle: 'Mga tagapangalaga ng Ranao, ang lawa sa kabundukan ng Mindanao',
      highlightsTitle: 'Mga Haligi ng Pamanang Maranao',
      featuredStoryLabel: 'Tampok na Kuwento ng Buwan',
      symbolTitle: 'Simbolo ng Araw',
      collectionTitle: 'Koleksyon ng Pamana',
      newsletterTitle: 'Tumanggap ng Isang Kuwentong Maranao Bawat Linggo',
      newsletterSub: 'Sumali sa mga mambabasa, guro, at pamilyang Maranao para sa lingguhang salaysay ng sining at tradisyon.',
    },
    labels: {
      lightTheme: 'Garing',
      darkTheme: 'Gabi ng Palasyo',
      readStory: 'Basahin ang Kabanata',
      bringHome: 'Iuwi ang Pamanang Ito',
      addToBag: 'Idagdag sa Bag',
    },
  },
  mrw: {
    announcement: 'Libri a kapakawit sa Pilipinas ko order a kalawanan ₱3,500 · Panduan ko Budaya a Mranaw',
    nav: {
      culture: 'Budaya',
      learn: 'Pangadi',
      gallery: 'Galeriya',
      shop: 'Padagang',
      about: 'Makapantag',
      bag: 'Bag',
    },
    hero: {
      kicker: 'Mga Taw sa Ranao · Lanao del Sur',
      headline: 'Kilala-a so Mranaw: Mga Taw sa Ranao',
      subline: 'Solot-a so Pusaka. Sabot-a so Totolan. So maratabat, okir, landap, ago so taritib o Pat a Pangampong a Ranao.',
      primaryCta: 'Panagipoon so Lakaw',
      secondaryCta: 'Ilaya so Pusaka',
    },
    home: {
      whoTitle: 'Antonaa so Mga Mranaw?',
      whoSubtitle: 'So mga taw ko Ranao a matatago ko kalookan o Mindanao',
      highlightsTitle: 'Mga Paka-asal o Budaya a Mranaw',
      featuredStoryLabel: 'Pili a Totolan ko Olan',
      symbolTitle: 'Padoman ko Alongan',
      collectionTitle: 'Pusaka a Padagang',
      newsletterTitle: 'Kowa ka sa Isa a Totolan a Mranaw Oman Diyamaat',
      newsletterSub: 'Makipag-upak ko mga pagari tano sa kapangadi ko kapipiya o okir, Darangen, ago so kapakadayon o budaya.',
    },
    labels: {
      lightTheme: 'Malinday',
      darkTheme: 'Kalibengan',
      readStory: 'Batiya-a so Totolan',
      bringHome: 'Owiten sa Walay so Pusaka',
      addToBag: 'Tagoon sa Bag',
    },
  },
};
