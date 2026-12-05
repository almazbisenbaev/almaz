/**
 * The three hero lines, set so each one runs edge to edge of `.site-container`.
 *
 * Every letter is its own box (so it can rise from a mask), which drops the
 * font's kerning. `kern` puts it back: the pair adjustment, in em, between the
 * letter at that index and the next one, measured from Inter ExtraBold (wght
 * 800). The size and left inset that make each line fill the width exactly
 * live in typeset.css as `--ts-fit` / `--ts-inset`, measured the same way
 * (ink edge to ink edge, at -0.045em tracking).
 */
export const HERO_LINES = [
  { text: "Hi, I’m Almaz,", kern: { 5: -0.031 }, avatar: true },
  { text: "a Full-Stack", kern: { 2: -0.0337, 8: 0.0049 } },
  { text: "Web Developer", kern: { 0: -0.0493, 5: -0.0173, 6: -0.0173 } },
];

export const HERO_TEXT = "Hi, I’m Almaz, a Full-Stack Web Developer";
