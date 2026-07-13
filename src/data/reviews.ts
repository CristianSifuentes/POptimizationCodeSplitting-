// 10,000 fake reviews for the virtual-scrolling demo.

export interface Review {
  id: number;
  author: string;
  stars: 1 | 2 | 3 | 4 | 5;
  text: string;
}

const AUTHORS = ['Ana', 'Luis', 'María', 'Carlos', 'Sofía', 'Diego', 'Elena', 'Jorge'];
const SNIPPETS = [
  'Exceeded my expectations, would buy again.',
  'Decent for the price, shipping was slow.',
  'The build quality is outstanding.',
  'Stopped working after two weeks.',
  'Perfect gift, my family loved it.',
  'Battery life is shorter than advertised.',
  'Customer support resolved my issue quickly.',
  'Exactly as described in the listing.',
];

export const REVIEW_COUNT = 10_000;

export function generateReviews(count: number): Review[] {
  const reviews: Review[] = [];
  for (let i = 0; i < count; i++) {
    reviews.push({
      id: i + 1,
      author: `${AUTHORS[i % AUTHORS.length]} ${String.fromCharCode(65 + (i % 26))}.`,
      stars: ((i * 7) % 5 + 1) as Review['stars'],
      text: `${SNIPPETS[i % SNIPPETS.length]} (review #${i + 1})`,
    });
  }
  return reviews;
}

export const REVIEWS: readonly Review[] = generateReviews(REVIEW_COUNT);
