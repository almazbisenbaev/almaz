import { PROFILES } from '@/lib/site';

// Add future personal projects here. Polyglossa and Planets and Stars now live
// in the portfolio (`data/works.js`). The homepage and preview share this collection, in display order.
export const projects = [
  {
    id: 'youtube',
    title: 'My YouTube Channel',
    shortTitle: 'YouTube',
    category: 'YouTube channel',
    description: 'Sharing what I learn, build, and discover in web development.',
    color: '#f8e5eb',
    accent: '#d9456a',
    link: PROFILES.youtube,
    cta: 'Watch on YouTube',
  },
  {
    id: 'glowy',
    title: 'Glowy Icons',
    shortTitle: 'Glowy',
    category: 'Design resource',
    description: 'Bright vector icons with soft shadows for a playful touch in your designs.',
    image: '/images/project-glowy.jpg',
    alt: 'Colorful Glowy vector icons, including a heart, star, and chat bubble',
    color: '#fff',
    accent: '#ec674b',
    link: 'https://www.figma.com/community/file/1452663046127877131/glowy-icons-v1-0',
    cta: 'View on Figma',
  },
];

