// Turns "covers/x.webp" into a link that works both locally and in a preview copy.
export const asset = (p) => import.meta.env.BASE_URL + p.replace(/^\//, '');
