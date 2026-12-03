import ArrowUpRight from '@/components/icons/arrow-up-right';
import { reviews } from '@/data/reviews';
import { PROFILES } from '@/lib/site';
import ReviewsStack from './reviews-stack';

const UPWORK = { name: 'Upwork', url: PROFILES.upwork };

/** `source` is `{ name, url }`: the platform the review was left on, and its link. */
export const ReviewCard = ({ quote, topic, source = UPWORK, ...rest }) => (
  <figure className="review-card bg-white rounded-3xl" {...rest}>
    <svg
      className="review-card-mark"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path d="M12 12a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1h-1.388q0-.527.062-1.054.093-.558.31-.992t.559-.683q.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 9 7.558V11a1 1 0 0 0 1 1zm-6 0a1 1 0 0 0 1-1V8.558a1 1 0 0 0-1-1H4.612q0-.527.062-1.054.094-.558.31-.992.217-.434.559-.683.34-.279.868-.279V3q-.868 0-1.52.372a3.3 3.3 0 0 0-1.085.992 4.9 4.9 0 0 0-.62 1.458A7.7 7.7 0 0 0 3 7.558V11a1 1 0 0 0 1 1z" />
    </svg>

    <blockquote className="review-card-text">{quote}</blockquote>

    <figcaption className="review-card-footer">
      {topic && <strong className="mb-3 block text-sm font-semibold">{topic}</strong>}
      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        className="extlink review-card-link"
      >
        <ArrowUpRight />
        View on {source.name}
      </a>
    </figcaption>
  </figure>
);

/** Three chosen quotes; the rest stay one click away. */
function FeaturedReviews() {
  return (
    <section className="section" aria-labelledby="reviews-title">
      <div className="site-container">

        <div className="block-header reviews-header">
          <h2 id="reviews-title" className="block-header-title">What people say</h2>
          <a className="reviews-source-link" href={PROFILES.upwork} target="_blank" rel="noopener noreferrer">
            All reviews <ArrowUpRight />
          </a>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-3">
          {reviews.filter((review) => review.featured).map((review) => (
            <ReviewCard key={review.id} quote={review.quote} topic={review.context} source={{ name: review.source.name, url: review.url }} />
          ))}
        </div>

      </div>
    </section>
  );
}

export default function ReviewsSection({ featured = false, stack = false }) {
  if (featured) return <FeaturedReviews />;
  if (stack) return <ReviewsStack reviews={reviews} />;

  return (
    <div className="section">
      <div className="site-container">

        <div className="block-header">
          <h2 className="block-header-title">What people say</h2>
        </div>

        {/* CSS columns, so cards of different lengths pack without gaps. */}
        <div className="reviews-masonry columns-1 md:columns-2 lg:columns-3 gap-6">
          {reviews.map((review) => (
            <ReviewCard key={review.id} quote={review.quote} source={{ name: review.source.name, url: review.url }} />
          ))}
        </div>

      </div>
    </div>
  );
}
