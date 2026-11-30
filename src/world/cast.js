// Casting: who works in this kitchen. Each person = a sculpted body + their own sculpted head + a wardrobe.
import { Human } from './human.js';

const W = 0xf4f1ea;
export function makeCast(models, people = []) {
  const H = (o) => { const h = new Human(models, o); people.push(h); return h; };
  return {
    chef: () => H({ body: 'chef', head: 'chef', scale: 1.06, skin: 0xf0c9b0, iris: 0x4a2d16, palette: { jacket: W, apron: 0xe2dccd, trousers: 0x3d4350, trim: 0xc8231f, hair: 0x23150e, hat: 0xfaf8f3 } }),
    cookA: () => H({ body: 'cookSlim', head: 'cookA', skin: 0xe6b494, iris: 0x3a5a36, palette: { jacket: W, apron: 0x2f6b46, trousers: 0x1f2126, hair: 0x4a2c16, hat: W } }),
    cookB: () => H({ body: 'cookStout', head: 'cookB', scale: 0.97, skin: 0xcc9773, iris: 0x2e1c10, palette: { jacket: W, apron: 0xb8261b, trousers: 0x1f2126, hair: 0x1b1310, hat: 0x2f6fb3 }, buttons: null }),
    cookC: () => H({ body: 'cookSlim', head: 'cookC', scale: 1.01, skin: 0xf5d0b6, iris: 0x3d6f8f, palette: { jacket: W, apron: 0xe9e4d8, trousers: 0x2b2e36, hair: 0xb08a4a, hat: W } }),
    waiterA: () => H({ body: 'waiter', head: 'waiter', skin: 0xe6b494, iris: 0x2e1c10, palette: { jacket: W, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair: 0x15100d }, buttons: null }),
    handA: () => H({ body: 'cookStout', head: 'handA', scale: 1.05, skin: 0xcf9a78, iris: 0x2e1c10, palette: { jacket: 0xb9c4c9, apron: 0xd8cdb4, trousers: 0x65707c, hair: 0x1b1310, hat: 0x9a2f24 }, buttons: null }),
    // more of the brigade, so the background workers are not clones (same sculpts, other builds / colouring / dress)
    cookD: () => H({ body: 'cookSlim', head: 'cookD', scale: 0.93, handScale: 0.7, skin: 0xe9bfa2, iris: 0x4a3320, palette: { jacket: W, apron: 0xe6e0d2, trousers: 0x2a2c33, hair: 0x2a1a12, hat: W, lip: 0xb9605a } }),       // a woman cook: hair tied back under her cap
    cookE: () => H({ body: 'cookStout', head: 'handB', scale: 1.02, skin: 0xd9a583, iris: 0x3b2a18, palette: { jacket: W, apron: 0x2c3a52, trousers: 0x23252b, hair: 0x2b1b12, hat: W } }),
    cookF: () => H({ body: 'cookSlim', head: 'cookB', scale: 1.0, skin: 0xa9744f, iris: 0x24160c, palette: { jacket: W, apron: 0xddd6c6, trousers: 0x2b2e36, hair: 0x120d0a, hat: 0xb8322a }, buttons: null }),
    handC: () => H({ body: 'cookSlim', head: 'cookC', scale: 0.96, skin: 0xe2ad8b, iris: 0x5a4326, palette: { jacket: 0xc9cdc4, apron: 0x6b5a45, trousers: 0x4d5560, hair: 0x5b3a1e, hat: 0xd9d4c8 }, buttons: null }),
    handB: () => H({ body: 'cookSlim', head: 'handB', scale: 0.98, skin: 0xf5d0b6, iris: 0x4f7a55, palette: { jacket: 0xb9c4c9, apron: 0xd8cdb4, trousers: 0x65707c, hair: 0x8a3d14, hat: 0x3d5f8f }, buttons: null }),
  };
}
