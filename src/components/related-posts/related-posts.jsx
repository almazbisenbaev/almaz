import Link from 'next/link';

import BlogThumbnail from '@/components/blog-thumb/blog-thumb';
import { internalPosts } from '@/data/posts';

/**
 * End-of-article block: other posts hosted on this site, plus links to the
 * blog index and the portfolio. Only on-site posts are listed so the links
 * keep readers (and search engines) on helloalmaz.com.
 *
 * @param {Object} props
 * @param {string} props.current - Slug of the post being read.
 * @param {number} [props.limit=3]
 */
export default function RelatedPosts({ current, limit = 3 }) {
  const others = internalPosts.filter((post) => post.slug !== current).slice(0, limit);
  if (others.length === 0) return null;

  return (
    <section aria-labelledby="related-posts-title" className="site-container mt-24 sm:mt-32">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
        <h2 id="related-posts-title" className="text-2xl font-bold tracking-title">More from the blog</h2>
        <Link href="/posts" className="text-sm text-neutral-600 hover:text-neutral-900 hover:underline">
          All posts
        </Link>
      </div>

      <div className="flex flex-col">
        {others.map((post) => (
          <BlogThumbnail key={post.slug} post={post} headingLevel="h3" />
        ))}
      </div>

      <p className="mt-10 text-neutral-600">
        I’m a freelance full-stack developer.{' '}
        <Link href="/#portfolio" className="font-medium text-neutral-900 underline underline-offset-4">
          See the websites and apps I’ve built
        </Link>
        .
      </p>
    </section>
  );
}
