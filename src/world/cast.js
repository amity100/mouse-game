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
    handA: () => H({ body: 'cookStout', head: 'handA', scale: 1.05, skin: 0xcf9a78, iris: 0x2e1c10, palette: { jacket: 0xb9c4c9, apron: 0xd8cdb4, trousers: 0x65707c, hair: 0x1b1310, hat: 0x2b2e36 }, buttons: null }),
    handB: () => H({ body: 'cookSlim', head: 'handB', scale: 0.98, skin: 0xf5d0b6, iris: 0x4f7a55, palette: { jacket: 0xb9c4c9, apron: 0xd8cdb4, trousers: 0x65707c, hair: 0x8a3d14, hat: 0x30343c }, buttons: null }),
  };
}
