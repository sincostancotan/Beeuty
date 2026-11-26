// Hero photo from Unsplash (Unsplash License). API terms: hotlink the images.unsplash.com URL, credit photographer and Unsplash with links.
// The download endpoint was called once when the photo was chosen (https://help.unsplash.com/en/articles/2511258-guideline-triggering-a-download).
const BASE = "https://images.unsplash.com/photo-1785581778868-79100f7fe56c?ixid=M3wxMTQ0OTIxfDB8MXxhbGx8fHx8fHx8fHwxNzk1NjI5MTk5fA&ixlib=rb-4.1.0&ar=3:2&fit=crop&q=75&fm=jpg";
const UTM = "utm_source=beeuty&utm_medium=referral";

export const HERO_PHOTO = {
  src: `${BASE}&w=1800`,
  srcSet: `${BASE}&w=640 640w, ${BASE}&w=1800 1800w`,
  alt: "Krim wajah, serum dropper, daun eukaliptus, dan bunga krem di atas meja marmer",
  author: "Henry Davidson",
  authorUrl: `https://unsplash.com/@henrydavisonny?${UTM}`,
  unsplashUrl: `https://unsplash.com/?${UTM}`,
};
