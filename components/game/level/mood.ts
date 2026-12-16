// starea casei: cand Paznicul vaneaza, luminile pâlpâie si se aude un zumzet jos;
// la Scoala, la vanatoare se taie de tot curentul (blackout)
// scris de bucla jocului, citit de lumini in useFrame
export const mood = { hunt: false, blackout: false };

export function resetMood() {
  mood.hunt = false;
  mood.blackout = false;
}
