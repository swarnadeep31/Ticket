/**
 * Motion tokens for `motion/react`, adapted from beUI by Saurabh Chauhan
 * (https://github.com/starc007/ui-components, MIT; see THIRD_PARTY_NOTICES.md).
 * CSS-side tokens live in styles/transitions.css.
 */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Press feedback on buttons and other tappable surfaces. */
export const SPRING_PRESS = { type: 'spring', stiffness: 500, damping: 30, mass: 0.6 } as const;

/** Shared-layout glides: pills and indicators moving between positions. */
export const SPRING_LAYOUT = { type: 'spring', stiffness: 380, damping: 34, mass: 0.7 } as const;
