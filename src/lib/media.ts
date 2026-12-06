/**
 * Marketing photography. Served from the Unsplash CDN (free to use under the
 * Unsplash License, no attribution required). To use your own photos, put them
 * in /public/images and replace `src` with e.g. '/images/hero.jpg'.
 */
const unsplash = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75`;

export interface Photo {
  src: (w: number, h: number) => string;
  alt: string;
}

const photo = (id: string, alt: string): Photo => ({ src: (w, h) => unsplash(id, w, h), alt });

export const PHOTOS = {
  hero: photo('photo-1559839734-2b71ea197ec2', 'A smiling doctor in a white coat standing outdoors'),
  consultation: photo('photo-1631217868264-e5b90bb7e133', 'A doctor talking with a patient during a consultation'),
  family: photo('photo-1576765608535-5f04d1e3f289', 'An older patient smiling while her doctor checks on her'),
  practice: photo('photo-1666214280557-f1b5022eb634', 'A doctor explaining a scan to a patient on a monitor'),
  care: photo('photo-1584515933487-779824d29309', 'Two people holding hands in reassurance'),
  doctor: photo('photo-1612349317150-e413f6a5b16d', 'A doctor with a stethoscope, arms folded'),
} as const;
