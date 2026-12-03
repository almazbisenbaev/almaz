import { PROFILES } from "@/lib/site";

/**
 * Client testimonials, rendered by `components/reviews-section`.
 *
 * Quotes are copied verbatim from the platform they were left on. No client
 * names are stored here.
 *
 *   source    Key of `REVIEW_SOURCES`: where the review was left. It supplies
 *             the platform name and the default link for the card.
 *   url       Optional link to this exact review. Without it the card links
 *             to the source's profile page.
 *   featured  Shown in the three-quote row on the home page.
 *   context   Optional line under the quote, e.g. "WordPress portfolio site ·
 *             US · 2025". Fill it from what the platform shows publicly.
 */
export const REVIEW_SOURCES = {
  upwork: { name: "Upwork", url: PROFILES.upwork },
  freelancer: { name: "Freelancer", url: PROFILES.freelancer },
};

const entries = [
  {
    id: "wordpress-portfolio-theme",
    source: "upwork",
    featured: true,
    quote:
      "Almaz did an excellent job developing my WordPress portfolio website. He handled the theme change and improvements with great skill and attention to detail. Communication was smooth, and he always kept me updated on progress. The site now looks more professional and works perfectly. I truly appreciate his hard work and would be happy to work with him again on future projects.",
  },
  {
    id: "repeat-client",
    source: "upwork",
    quote:
      "Almaz is very knowledgeable person, he know exactly what he is doing. He has vey deep knowledge of the job. This is a second time dealing with him, both times he delivered the job well.",
  },
  {
    id: "time-consuming-job",
    source: "upwork",
    quote:
      "Almaz did an exceptional work and he was very helpful. The job was time consuming but Almaz be able to navigate through and finish the job. He completed everything I requested. he is very patient and willing to listen. He even offered me a free no charge update if I needed one. Almaz is very professional and I highly recommended him for this type of job.",
  },
  {
    id: "site-setup-with-guide",
    source: "upwork",
    featured: true,
    quote:
      "Almaz was so helpful in setting up my website! He completed everything that I needed but faster than I had expected and the finished results exceeded my expectations. I will definitely be using his work in the future for any additional projects. He was so communicative and even made me a guide on maintaining what he had completed to make sure I was able to utilize all of the things he set in place. Overall I highly recommend Almaz and I am so glad I found him!",
  },
  {
    id: "ux-and-business-oriented",
    source: "upwork",
    featured: true,
    quote:
      "Amazing, quality work, Almaz is smart, fast has great UX skills and is also business oriented so he will make sure to get you the results for your business!",
  },
  {
    id: "responsive-communication",
    source: "upwork",
    quote:
      "Almaz was great at setting up our website and very responsive with communications. Highly recommend if you need Wordpress assistance.",
  },
  {
    id: "frontend-requirements",
    source: "freelancer",
    quote:
      "It's really good to work with Almaz as he understands most of the requirements and gives result accurately. He has exceptional knowledge on Frontend development and understand requirements quite well.",
  },
  {
    id: "quick-javascript-help",
    source: "freelancer",
    quote:
      "It was a pleasure working with Almaz, he's professional and skilled. He took no time in understanding the requirement and delivered the results real quick.",
  },
  {
    id: "real-estate-ui-design",
    source: "freelancer",
    quote:
      "Almaz was excellent from the start and throughout the entirety of the project. He always made sure to ask for the necessary information before beginning his work. Once he began, he was efficient and on time. Almaz was happy to make any edits that I suggested and offered many valuable opinions along the way.",
  },
];

/** Each review resolved to `{ ...entry, source: { name, url }, url }`. */
export const reviews = entries.map((entry) => {
  const source = REVIEW_SOURCES[entry.source];
  return { ...entry, source, url: entry.url ?? source.url };
});
