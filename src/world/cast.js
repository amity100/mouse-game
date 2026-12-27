// Casting: who works in this kitchen, and who eats in the hall. Every person is a body and a head of public/cast.pack (recipes: tools/people/cast.py);
// colours by material name (palette) dress the same person differently.
import { Human } from './human.js';

/** (kept for the scenes that still ask for them: the new people have their own hands and clothes) */
export const handOf = (models) => models;
export const clothOf = (models) => models;

export function makeCast(models, people = []) {
  const DARK = 0x4a4241;          // (the waiters' trousers: in the pictures a warm grey-brown, almost black in the shade: never navy, never plum)
  const H = (body, o = {}) => { const h = new Human(models, { body, ...o }); people.push(h); return h; };
  return {
    // ---- the kitchen
    chef: (o) => { const h = H('chef', { skin: 0xd99d80, star: 1, ...o }); h.near = 1.5; return h; },      // (a man who stands over fires: ruddy; the picture is about him: he keeps his finest model longest)
    cookA: (o) => H('cookA', o),            // the round one with the red moustache
    cookB: (o) => H('cookB', o),            // the long thin one
    cookC: (o) => H('cookC', o),            // broad, dark, a blue kerchief
    cookD: (o) => H('rosa', o),             // Rosa: red headscarf, blue-grey apron
    cookE: (o) => H('beppe', o),            // Beppe: short white cap, dark beard
    cookF: (o) => H('cookF', o),            // the apprentice
    pastry: (o) => H('pastry', o),          // the pastry cook: big, soft, floury
    rosa: (o) => H('rosa', o), beppe: (o) => H('beppe', o),
    porter: (o) => H('porter', o), cleaner: (o) => H('cleaner', o),
    // ---- the storeroom
    handA: (o) => H('handA', { star: 0.6, ...o }),            // broad, bearded, the rolling pin
    handB: (o) => H('handB', { star: 0.6, ...o }),            // young, thin, curly, the burnt pan
    handC: (o) => H('porter', { palette: { shirt: 0x8c9a86, vest: 0x4a4038 }, ...o }),
    // ---- waiters
    waiterA: (o) => H('waiter', { palette: { trousers: DARK }, ...o }), waiterK: (o) => H('waiterK', { palette: { trousers: DARK }, ...o }),
    waiterB: (o) => H('waiter', { head: 'waiterK', palette: { hair: 0x6b4327, brow: 0x5a3820, trousers: DARK }, iris: 0x4f7a8f, ...o }), waiterC: (o) => H('waiterT', { palette: { apron: 0x7e2c46, string: 0x7e2c46, trousers: DARK }, scale: 0.98, ...o }),      // (the pass: between kitchen and hall)
    waiterR: (o) => H('waiter', { palette: { vest: 0x562a40, apron: 0x7e2c46, string: 0x7e2c46, trousers: DARK }, ...o }),
    waiterS: (o) => H('waiterK', { palette: { vest: 0x562a40, apron: 0xe2d3b8, string: 0xe2d3b8, trousers: DARK }, ...o }),
    waiterT: (o) => H('waiterT', { palette: { trousers: DARK }, ...o }),        // the man with the tray: black waves, a moustache, a cream apron
    waitress: (o) => H('waitress', o),      // aubergine waistcoat and long skirt, a cream apron with a great bow, curls pinned up with a red flower
    // ---- the hall
    lady: (o) => H('lady', o), nonna: (o) => H('nonna', o), gent: (o) => H('gent', o), elder: (o) => H('elder', o), baby: (o) => H('baby', { close: true, bounce: 1.2, irisR: 0.57, iris: 0x6c4222, ...o }),
    ladyHat: (o) => H('ladyHat', o), manHat: (o) => H('manHat', o), uncle: (o) => H('uncle', o), youth: (o) => H('youth', o),
  };
}
/** everybody with a name of their own, in the order of the contact sheets */
export const EVERYBODY = ['chef', 'cookA', 'cookB', 'cookC', 'rosa', 'beppe', 'cookF', 'pastry', 'waiterA', 'waiterK', 'waiterT', 'waitress', 'porter', 'cleaner', 'handA', 'handB', 'lady', 'gent', 'nonna', 'elder', 'youth', 'ladyHat', 'manHat', 'uncle', 'baby'];
