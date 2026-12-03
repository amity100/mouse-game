// Casting: who works in this kitchen. Each person = a sculpted body + their own sculpted head + a wardrobe.
import { Human } from './human.js';

const W = 0xf4f1ea;
/** (cast18) a person with other hands than the shared sculpt: the Human class asks for 'hand'; this hands it `name` instead */
export function handOf(models, name) { return { get: (n) => models.get(n === 'hand' ? name : n), has: (n) => models.has(n === 'hand' ? name : n) }; }
/** (cast18) a person whose apron is another body's cloth: asked for 'body.<x>.cloth', the Human class gets 'body.<name>.cloth' */
export function clothOf(models, name) { const f = (n) => (/^body\.[^.]+\.cloth$/.test(n) ? 'body.' + name + '.cloth' : n); return { get: (n) => models.get(f(n)), has: (n) => models.has(f(n)) }; }
export function makeCast(models, people = []) {
  const H = (o) => { const h = new Human(o.hand ? handOf(models, o.hand) : o.clothOf ? clothOf(models, o.clothOf) : models, o); people.push(h); return h; };
  return {
    // (storybook chef: tanned and ruddy, black hair and moustache, white jacket and toque, CRIMSON apron, dark trousers, very large hands)
    chef: () => H({ body: 'chef', head: 'chef', scale: 1.06, skin: 0xe2ab98, iris: 0x2a170c, headScale: 1.22, handScale: 1.26, palette: { jacket: 0xf3efe6, apron: 0xa8162c, trousers: 0x33303f, trim: 0xa8162c, hair: 0x17110f, hat: 0xfbf9f4, shoe: 0x1a1718 } }),
    cookA: () => H({ body: 'cookSlim', head: 'cookA', skin: 0xe6b494, iris: 0x3a5a36, palette: { jacket: W, apron: 0x2f6b46, trousers: 0x1f2126, hair: 0x4a2c16, hat: W } }),
    cookB: () => H({ body: 'cookStout', head: 'cookB', scale: 0.97, skin: 0xcc9773, iris: 0x2e1c10, palette: { jacket: W, apron: 0xb8261b, trousers: 0x1f2126, hair: 0x1b1310, hat: 0x2f6fb3 }, buttons: null }),
    cookC: () => H({ body: 'cookSlim', head: 'cookC', scale: 1.01, skin: 0xf5d0b6, iris: 0x3d6f8f, palette: { jacket: W, apron: 0xe9e4d8, trousers: 0x2b2e36, hair: 0xb08a4a, hat: W } }),
    waiterA: () => H({ body: 'waiter', head: 'waiter', skin: 0xe6b494, iris: 0x2e1c10, palette: { jacket: W, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair: 0x15100d }, buttons: null }),
    waiterK: () => H({ cloth: false, body: 'waiter', head: 'waiter', skin: 0xe6b494, iris: 0x2e1c10, palette: { jacket: W, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair: 0x15100d }, buttons: null }),      // the waiter who kicks: no long apron, so the leg reads
    handA: () => H({ body: 'cookStout', head: 'handA', scale: 1.05, skin: 0xcf9a78, iris: 0x2e1c10, palette: { jacket: 0xb9c4c9, apron: 0xd8cdb4, trousers: 0x65707c, hair: 0x1b1310, hat: 0x9a2f24 }, buttons: null }),
    // more of the brigade, so the background workers are not clones (same sculpts, other builds / colouring / dress)
    cookD: () => H({ body: 'cookSlim', head: 'cookD', scale: 0.93, handScale: 0.74, headScale: 1.14, skin: 0xe6b8a4, iris: 0x3a2416, palette: { jacket: W, apron: 0x7a2f3c, trousers: 0x2a2c33, hair: 0x1d1512, hat: 0xc21e28, lip: 0xc48478 }, buttons: null }),       // the woman cook: a red headscarf knotted over one ear, dark hair in a bun, a plum apron over a white blouse       // a woman cook: hair tied back under her cap
    cookE: () => H({ body: 'cookStout', head: 'handB', scale: 1.02, headScale: 1.14, skin: 0xd9a58c, iris: 0x3b2a18, palette: { jacket: W, apron: 0x59606e, trousers: 0x23252b, hair: 0x241711, hat: W } }),       // the bearded cook in the flat cap
    cookF: () => H({ body: 'cookSlim', head: 'cookB', scale: 1.0, skin: 0xa9744f, iris: 0x24160c, palette: { jacket: W, apron: 0xddd6c6, trousers: 0x2b2e36, hair: 0x120d0a, hat: 0xb8322a }, buttons: null }),
    handC: () => H({ body: 'cookSlim', head: 'cookC', scale: 0.96, skin: 0xe2ad8b, iris: 0x5a4326, palette: { jacket: 0xc9cdc4, apron: 0x6b5a45, trousers: 0x4d5560, hair: 0x5b3a1e, hat: 0xd9d4c8 }, buttons: null }),
    handB: () => H({ body: 'cookSlim', head: 'handB', scale: 0.98, skin: 0xf5d0b6, iris: 0x4f7a55, palette: { jacket: 0xb9c4c9, apron: 0xd8cdb4, trousers: 0x65707c, hair: 0x8a3d14, hat: 0x3d5f8f }, buttons: null }),
    // ---- CAST18, the dining room ----
    // the baby girl (about a year old, ~77 cm): her own small skeleton (the same bones as everyone's), her own hands; a pink babydoll dress, white collar and socks, a bow
    baby: () => H({ body: 'baby', head: 'baby', hand: 'hand.baby', scale: 0.92, headScale: 1.1, handScale: 0.42, skin: 0xf6d2c4, iris: 0x5a3a22, buttons: null, palette: { dress: 0xf2a0b8, trim: 0xfaf6f0, bloomer: 0xf9e1e8, sock: 0xfbfaf6, sole: 0xe7dada, hair: 0x4a2c1c, hat: 0xe0457a, lip: 0xe0848f, blush: 0xf2aaa8, socket: 0xeec3b4 } }),
    // the young woman in the red dress off her shoulders, a red flower in her dark hair (the reference picture)
    lady: () => H({ body: 'lady', head: 'lady', scale: 0.93, headScale: 1.1, handScale: 0.7, skin: 0xedc2a2, iris: 0x3a2416, buttons: null, palette: { dress: 0xb3141f, skirt: 0xa5121c, leg: 0xedc2a2, shoe: 0x2a0b0d, sole: 0x140808, trim: 0xf3efe6, hair: 0x1d1310, lip: 0xb5343a, petal: 0xc4161c, gold: 0xd9a84a } }),
    // the old lady: grey hair in a bun, pearls, a plum dress with a white collar, dark stockings
    nonna: () => H({ body: 'nonna', head: 'nonna', scale: 0.88, headScale: 1.12, handScale: 0.72, skin: 0xe9c0a8, iris: 0x4a5a5e, buttons: null, palette: { dress: 0x4a2a4e, skirt: 0x432548, leg: 0x6a5850, shoe: 0x1a1416, sole: 0x0c0a0a, trim: 0xf3efe6, hair: 0xb9b6b0, lip: 0xb86a66, pearl: 0xf0ebe0 } }),
    // the gentleman in the waistcoat (the waiter's body without the apron: a charcoal waistcoat and bow tie over a white shirt), dark hair combed back
    gent: () => H({ cloth: false, body: 'waiter', head: 'gent', scale: 1.0, skin: 0xe6b494, iris: 0x3a5a36, palette: { jacket: W, trim: 0x2b2e3a, apron: 0x16161a, trousers: 0x1c1d24, hair: 0x2a1e18, shoe: 0x141112 }, buttons: null }),
    // the old man with the wine: grey hair and beard, a dark suit, a wine-red tie
    elder: () => H({ body: 'suit', head: 'elder', scale: 0.99, headScale: 1.1, skin: 0xd9a58c, iris: 0x4a5560, palette: { jacket: 0x33363f, trousers: 0x2b2d35, apron: W, trim: 0x7a1826, hair: 0xb4b1ac, shoe: 0x141112 }, buttons: null }),
    // the dining room's waiters (the reference picture): white shirt, red waistcoat and bow tie, a long red apron tied in a bow at the back, dark trousers
    waiterR: () => H({ body: 'waiter', clothOf: 'redwaiter', head: 'waiter', skin: 0xe6b494, iris: 0x2e1c10, palette: { jacket: W, trim: 0x8f1722, apron: 0x9c1a26, trousers: 0x1b1b20, hair: 0x15100d, shoe: 0x141112 }, buttons: null }),
    waiterS: () => H({ body: 'waiter', clothOf: 'redwaiter', head: 'gent', scale: 1.03, skin: 0xcc9773, iris: 0x2e1c10, palette: { jacket: W, trim: 0x8f1722, apron: 0x9c1a26, trousers: 0x1b1b20, hair: 0x1b1310, shoe: 0x141112 }, buttons: null }),
    waiterT: () => H({ body: 'waiter', clothOf: 'redwaiter', head: 'cookC', scale: 0.97, skin: 0xf0c9b0, iris: 0x3d6f8f, palette: { jacket: W, trim: 0x8f1722, apron: 0x9c1a26, trousers: 0x1b1b20, hair: 0x6b3a1a, hat: 0x8f1722, shoe: 0x141112 }, buttons: null }),
  };
}
