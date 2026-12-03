import Image from 'next/image';
import Link from 'next/link';

import PostBreadcrumbs from '@/components/post-breadcrumbs/post-breadcrumbs';
import RelatedPosts from '@/components/related-posts/related-posts';
import BlogJsonLd from '@/components/seo/blog-json-ld';
import { findPost, postDate, postPath } from '@/data/posts';
import { AUTHOR_NAME, SITE_URL, TWITTER_HANDLE } from '@/lib/site';

const post = findPost('wordpress-vs-custom-website');

/* The cover is still being prepared, so everything that uses it is optional. */
const COVER_ALT = 'A well-used brass key beside a newly machined steel key';
const coverImages = post.thumbnail
  ? [{ url: post.thumbnail, width: 1200, height: 630, alt: COVER_ALT }]
  : undefined;

export const metadata = {
  title: post.title,
  description: post.description,
  alternates: { canonical: postPath(post) },
  /* An unlisted post is reachable by URL only; keep it out of search results too. */
  ...(post.unlisted && { robots: { index: false, follow: false } }),
  openGraph: {
    type: 'article',
    locale: 'en_US',
    url: `${SITE_URL}${postPath(post)}`,
    title: post.title,
    description: post.description,
    siteName: AUTHOR_NAME,
    publishedTime: `${post.publishedAt}T00:00:00Z`,
    images: coverImages,
  },
  twitter: {
    card: post.thumbnail ? 'summary_large_image' : 'summary',
    title: post.title,
    description: post.description,
    creator: TWITTER_HANDLE,
    images: post.thumbnail ? [post.thumbnail] : undefined,
  },
};

function PostFigure({ src, width, height, alt, className = 'max-w-2xl', children }) {
  return (
    <figure className={`my-8 ${className}`}>
      <Image
        src={src}
        width={width}
        height={height}
        sizes="(max-width: 767px) calc(100vw - 40px), 672px"
        alt={alt}
        className="h-auto w-full rounded-xl border border-neutral-200"
      />
      <figcaption className="mt-3 text-sm leading-relaxed text-neutral-500">
        {children}
      </figcaption>
    </figure>
  );
}

const recommendations = [
  ['Company or portfolio site you want to edit yourself', 'WordPress'],
  ['Online shop', 'WordPress with WooCommerce'],
  ['Several languages, lots of pages', 'WordPress'],
  ['A product people log in to and use', 'Custom build'],
  ['Web and mobile app sharing data', 'Custom build'],
  ['Heavily interactive or 3D experience', 'Custom build'],
];

export default function PostWordpressVsCustomWebsite() {
  return (
    <article className="min-h-screen pt-12 sm:pt-24">
      <BlogJsonLd post={post} />

      <div className="site-container">
        <div className="max-w-3xl mx-auto">
          <PostBreadcrumbs title={post.title} />

          <header className="mb-10 sm:mb-16">
            <h1 className="text-4xl/none sm:text-7xl/none font-bold mb-8 tracking-title">{post.title}</h1>
            <div className="text-neutral-400 font-medium text-xs mt-4">
              <time dateTime={post.publishedAt}>{postDate(post)}</time>
            </div>
          </header>
        </div>
      </div>

      {/* IMAGE 1, cover: /public/blog/wordpress-vs-custom-website-cover.jpg, 1200×630.
          Appears once `thumbnail` is set on this post in src/data/posts.js. */}
      {post.thumbnail && (
        <div className="site-container post-cover mb-10 sm:mb-16">
          <Image
            src={post.thumbnail}
            width={1200}
            height={630}
            loading="eager"
            sizes="(max-width: 639px) 100vw, (max-width: 767px) 592px, (max-width: 1023px) 720px, (max-width: 1279px) 976px, (max-width: 1535px) 1232px, 1488px"
            alt={COVER_ALT}
            className="w-full h-auto sm:rounded-xl"
          />
        </div>
      )}

      <div className="site-container">
        <div className="max-w-3xl mx-auto">
          <div className="article [&_a]:underline [&_a]:decoration-neutral-400 [&_a]:underline-offset-4 [&_a:hover]:decoration-neutral-900">
            <p>This website runs on Next.js. So does Polyglossa, my language practice app. When nobody's paying me, I pick the shiny modern stuff every single time.</p>

            <p>Most of the websites I build for clients run on WordPress.</p>

            <p>Yes, that WordPress. The one developers bury every year, and which keeps refusing to stay buried. Stubbornly alive.</p>

            <p>It's not nostalgia, and I haven't lost a bet. My own projects can be as fiddly as I like, because I'm the poor bastard who maintains them. A client's site has a different job. It has to keep working when I'm not in the room, and somebody who has never seen a line of code has to be able to change the opening hours on a Friday afternoon. Preferably without calling me.</p>

            <p>So when someone asks "is WordPress still okay?", I answer the question with questions. Annoying, I know. Here they are, so you can answer them before you talk to any developer. Me included.</p>

            <h2>Who will update the site after launch?</h2>

            <p>This one question decides more projects than all the technical ones combined.</p>

            <p>A website is never done. Prices change, someone joins the team, a product sells out, the summer menu kicks out the winter one. Somebody has to type those changes in, and it matters a lot whether that somebody is you or a developer you have to email and then wait for.</p>

            <p>With WordPress, it's you. Log in, open the page, change the text, hit Update. Done. Adding a product or posting to the blog works the same way. Nothing gets rebuilt, nothing gets "deployed", and nobody sends you an invoice for fixing a typo. A typo invoice is a very real and very stupid thing.</p>

            {/* IMAGE 2, WordPress editor screenshot (not prepared yet).
                A page open in the editor with a paragraph mid-edit and the Update button visible.
                Take it from a demo or staging site, about 1600px wide. Then add:
                <PostFigure src="/blog/wordpress-vs-custom-website-editor.jpg" width={…} height={…}
                  alt="The WordPress editor with a page open and a paragraph being edited">
                  Changing a page in WordPress. No developer was harmed.
                </PostFigure> */}

            <p>A custom-built site doesn't come with any of that. Either the developer bolts a separate content system on top (one more service, one more login, quite often one more monthly bill), or every tiny change goes through them. Some clients are fine with that. Most find out around month three that they're extremely not fine.</p>

            <p>That's why my clients get to poke at the editing on a preview site before launch, and get an editing guide with the finished thing. If you can't comfortably update your own website, I'm not done. I'm just gone.</p>

            <h2>What does the site need to do?</h2>

            <p>Write the list down. On paper, like an animal. For most businesses it goes: a handful of pages, a contact form, maybe a blog, maybe a shop, maybe bookings, maybe a second language.</p>

            <p>Every item there is a solved problem in WordPress. Boringly solved. A shop is the clearest case: WooCommerce already does products and their variations, the cart, payments, shipping rules, tax, order emails and stock. Building that from scratch means paying a developer to reinvent the checkout, slowly, with fresh new bugs nobody has met yet. Artisanal bugs. Handmade.</p>

            <p>That's why the shop I built for <Link href="/silverskin">Silverskin Coffee</Link>, a Dublin roastery, runs on WooCommerce. The custom work went where it shows: the catalogue, the product pages, the subscription flow where you pick your coffee, roast, grind and how often it lands at your door. That's the part where a coffee roaster is different from every other shop. Taking the money is the part where it's exactly the same, so WooCommerce does that.</p>

            <PostFigure
              src="/images/portfolio/silverskin-cover.jpg"
              width={1440}
              height={810}
              alt="Silverskin Coffee's online shop homepage"
            >
              Silverskin Coffee's shop. Custom up front, WooCommerce in the basement.
            </PostFigure>

            <p>That's my whole rule, really. Custom code goes where your business is different. Where it's the same as everybody else's, use the thing that already works and go have lunch.</p>

            <p>Languages, same story. One of the WordPress sites I worked on has hundreds of pages in several languages, all generated and updated automatically. Sounds like a job for Very Serious Custom Software. It was a job for WordPress.</p>

            <h2>What does it cost after the first invoice?</h2>

            <p>Everybody compares the price of the build. The price that actually bites is the next three years.</p>

            <p>Numbers, since we're here: a custom WordPress theme from me is usually $1,200 to $3,000, and a WooCommerce store $2,000 to $5,000. A fully custom build of the same site costs more, because more of it gets written by hand, and hands are expensive. But the bigger difference shows up later.</p>

            <p>WordPress is cheap to keep. Hosting for it is everywhere, at every price. More importantly, an enormous number of developers know it. If I vanish tomorrow, or you just get sick of me, another WordPress developer can pick the site up without starting over. You're never locked to me. I think that's how it should be, even if it's terrible for my job security.</p>

            <p>A custom build narrows your options. Fewer people can maintain it, they tend to charge more, and whoever inherits it first has to figure out what the hell the previous developer was thinking. That's not a reason to never go custom. It's a cost, and it should be on the table before you choose, not after.</p>

            <p>WordPress isn't free to run either, and I'd be lying if I skipped that part. It needs updates, backups and somebody keeping an eye on it. A neglected WordPress site ages like milk. That's what a maintenance plan is for. Mine starts at $150 a month, which is small and predictably predictable next to rebuilding a site that was left alone for four years.</p>

            <h2>"But isn't WordPress slow and insecure?"</h2>

            <p>You've probably heard this one, possibly from a developer who wanted to sell you something else.</p>

            <p>WordPress sites are often slow. True. WordPress itself usually isn't why. The usual suspects: a heavy page builder, twenty plugins each dragging in their own scripts, and photos uploaded straight from the camera at the size of a billboard. A custom theme with a few well-picked plugins loads fast. Even a page-builder site can be saved: I wrote up <a href="https://www.threads.com/@almazbisenbaev/post/DLKwRKuRv0O">how I got an Elementor site to win PageSpeed</a>.</p>

            {/* IMAGE 4, PageSpeed result (optional, not prepared yet).
                A real PageSpeed Insights screenshot from one of your WordPress sites, with the
                tested URL cropped out unless the client is fine with it. The existing
                /images/pagespeed-100.jpg is a drawn "100" badge, not a measurement, so it is not
                used here. Then add:
                <PostFigure src="/blog/wordpress-vs-custom-website-pagespeed.jpg" width={…} height={…}
                  alt="PageSpeed Insights showing a performance score of … for a WordPress site">
                  A WordPress site, measured.
                </PostFigure> */}

            <p>Security is the same story. Sites mostly get broken into through outdated plugins and weak passwords, not through WordPress's core. Fewer plugins, regular updates, proper logins, and most of the risk is gone. None of it is exciting. Excitingly unexciting, which is exactly what you want from security.</p>

            <h2>When I'd tell you not to use WordPress</h2>

            <p>Sometimes WordPress is the wrong tool, and I'll tell you so before you've spent a cent.</p>

            <p><b>When you're building a product, not a website.</b> If people log in and do stuff, if there are dashboards, messages arriving in real time, or a mobile app sharing the same data, you need an application. <Link href="/polyglossa">Polyglossa</Link> runs on the web and on Android from one Next.js and Supabase backend. WordPress would've fought me the whole way, and WordPress fights dirty.</p>

            <PostFigure
              src="/images/portfolio/polyglossa-app.jpg"
              width={720}
              height={1280}
              alt="Polyglossa chat screen with a Spanish greeting from an AI persona named Isabella"
              className="max-w-xs"
            >
              Polyglossa: accounts, live chat, a mobile app. Not a WordPress-shaped problem.
            </PostFigure>

            <p><b>When the site is the experience.</b> My <a href="https://planets-and-stars.vercel.app/">Planets and Stars</a> project compares planets and stars in interactive 3D, right in the browser. There's no content to manage there, just the thing itself. A content system would have nothing to do all day.</p>

            <p><b>When the site is tiny and never changes.</b> A one-pager for an event, with a developer already around, can be plain static files. They cost almost nothing to host and there's nothing to update. Beautifully nothing.</p>

            <p><b>When you already have an engineering team</b> and weird traffic or performance needs. Then you have people whose actual job is maintaining custom software, and everything above looks different.</p>

            <h2>The short version</h2>

            <div className="my-8 overflow-x-auto">
              <table className="w-full border-collapse text-left text-base sm:text-lg">
                <thead>
                  <tr className="border-b border-neutral-300">
                    <th scope="col" className="py-3 pr-6 font-semibold">Your situation</th>
                    <th scope="col" className="py-3 font-semibold">I'd suggest</th>
                  </tr>
                </thead>
                <tbody>
                  {recommendations.map(([situation, suggestion]) => (
                    <tr key={situation} className="border-b border-neutral-200">
                      <td className="py-3 pr-6">{situation}</td>
                      <td className="py-3 font-medium whitespace-nowrap">{suggestion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2>What I'm actually choosing</h2>

            <p>I don't pick WordPress because it's exciting. It's about as exciting as a dishwasher. I pick it when it gets a business a good website for a sensible price, and lets them keep running it without me.</p>

            <p>And when your project really is a product, I'll say so, and we'll build it properly.</p>

            <p>Not sure which side you're on? <Link href="/wordpress-developer">Send me a few lines about it</Link> and I'll tell you what I'd do. That answer is free, and it won't always be WordPress.</p>
          </div>
        </div>
      </div>
      <RelatedPosts current={post.slug} />
    </article>
  );
}
