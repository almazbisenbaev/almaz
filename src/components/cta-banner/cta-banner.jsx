import Image from 'next/image';
import { ExternalLink } from 'lucide-react';

import Button from '@/components/button/button';
import { PROFILES } from '@/lib/site';

/**
 * Dark closing banner: a headline and contact buttons on the left, a photo on
 * the right. Used at the bottom of the homepage and the WordPress page.
 *
 * @param {Object} props
 * @param {string} [props.id] - Lets the heading label the section.
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} props.description
 * @param {string} props.imageAlt
 */
export default function CtaBanner({ id, title, description, imageAlt }) {
  return (
    <section aria-labelledby={id} className="site-container py-16 md:py-24">
      <div className="bg-[#0A0A0A] relative overflow-hidden rounded-[32px] md:rounded-[40px] text-white border border-white/10 p-8 sm:p-12 lg:p-20">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center">

            <h2 id={id} className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-title leading-[1.08] text-white">{title}</h2>

            <p className="mt-6 text-base sm:text-xl text-neutral-300 leading-relaxed max-w-xl">
              {description}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button href={PROFILES.telegram} variant="telegram" className="h-12 px-6">
                Telegram
                <ExternalLink size={18} />
              </Button>
              <Button href={PROFILES.whatsapp} variant="whatsapp" className="h-12 px-6">
                WhatsApp
                <ExternalLink size={18} />
              </Button>
              <Button href={PROFILES.upwork} variant="outline-white" className="h-12 px-6">
                Hire me on Upwork
                <ExternalLink size={18} />
              </Button>
            </div>
          </div>
          <div className="lg:col-span-5 relative group">
            <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/5] w-full rounded-2xl md:rounded-3xl overflow-hidden bg-neutral-900">
              <Image
                src="/images/me-2.jpg"
                alt={imageAlt}
                fill
                className="object-cover object-top"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
