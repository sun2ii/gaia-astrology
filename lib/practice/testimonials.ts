/**
 * What clients said, shown on the home page. Only real words, only with their permission.
 * The studio (Growth → Testimonials) writes these lines for you: copy them in here and redeploy.
 * While the list is empty, the home page shows nothing in their place.
 */
export type Testimonial = { name: string; text: string; detail: string };

export const TESTIMONIALS: Testimonial[] = [];
