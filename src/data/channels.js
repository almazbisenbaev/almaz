import { PROFILES } from '@/lib/site';

// Where I publish outside client work, in display order. Portfolio pieces,
// Glowy Icons included, live in `data/works.js`.
export const channels = [
  {
    id: 'youtube',
    title: 'YouTube',
    description: 'Sharing what I learn, build, and discover in web development.',
    link: PROFILES.youtube,
    cta: 'Watch on YouTube',
  },
  {
    id: 'blog',
    title: 'Blog',
    description: 'Articles on building websites, picking a stack, and the occasional cursed programming language.',
    link: '/posts',
    cta: 'Read the blog',
  },
];
