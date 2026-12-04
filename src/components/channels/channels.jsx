import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import Button from '@/components/button/button';
import { channels } from '@/data/channels';
import { internalPosts, postDate, postPath } from '@/data/posts';
import MobileChannelCarousel from './mobile-channel-carousel';
import s from './channels.module.css';

function YouTubeArt() {
  return <div className={s.videoArt}><Image src="/me.jpg" alt="Almaz" width={240} height={240} /><span className={s.youtubeBadge}><svg className={s.youtubeIcon} viewBox="0 0 24 24" role="img" aria-label="Play"><path d="M6 6.7C6 4.9 7.6 4 9.1 4.9L18.7 10.5C20.2 11.4 20.2 12.6 18.7 13.5L9.1 19.1C7.6 20 6 19.1 6 17.3Z" fill="#ff0000" /></svg></span></div>;
}

/** The three newest articles hosted here, so the card shows what the blog is about. */
function BlogArt() {
  return <div className={s.blogArt}>
    <ul className={s.postList} aria-label="Latest articles">
      {internalPosts.slice(0, 3).map(post => <li key={post.slug}>
        <time dateTime={post.publishedAt}>{postDate(post)}</time>
        <Link href={postPath(post)}>{post.title}</Link>
      </li>)}
    </ul>
  </div>;
}

function ChannelLink({ channel }) {
  const external = channel.link.startsWith('http') || channel.link.startsWith('//');
  return <Button variant="black" className={s.channelButton} href={channel.link}>{channel.cta}<ChevronRight size={18} aria-hidden="true" />{external && <span className={s.srOnly}> (opens in a new tab)</span>}</Button>;
}

function Card({ channel }) {
  return <article className={s.card}>
    <div className={s.art}>{channel.id === 'blog' ? <BlogArt /> : <YouTubeArt />}</div>
    <div className={s.cardCopy}><h3>{channel.title}</h3><p className={s.description}>{channel.description}</p><ChannelLink channel={channel} /></div>
  </article>;
}

export default function Channels() {
  return <section id="channels" className={`section ${s.section}`} aria-labelledby="channels-title">
    <div className="site-container">
      <header className={s.heading}>
        <div><p>Where I talk shop</p><h2 id="channels-title">Channels.</h2></div>
      </header>
      <MobileChannelCarousel labelledBy="channels-title">
        {channels.map(channel => <Card key={channel.id} channel={channel} />)}
      </MobileChannelCarousel>
    </div>
  </section>;
}
