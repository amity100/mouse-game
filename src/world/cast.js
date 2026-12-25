// Casting: who works in this kitchen, and who eats in the hall. Every person is a body and a head of public/cast.pack (recipes: tools/people/cast.py);
// colours by material name (palette) dress the same person differently.
import { Human } from './human.js';

/** (kept for the scenes that still ask for them: the new people have their own hands and clothes) */
export const handOf = (models) => models;
export const clothOf = (models) => models;

export function makeCast(models, people = []) {
  const H = (body, o = {}) => { const h = new Human(models, { body, ...o }); people.push(h); return h; };
  return {
    // ---- the kitchen
    chef: (o) => H('chef', o),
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
    handA: (o) => H('handA', o),            // broad, bearded, the rolling pin
    handB: (o) => H('handB', o),            // young, thin, curly, the burnt pan
    handC: (o) => H('porter', { palette: { shirt: 0x8c9a86, vest: 0x4a4038 }, ...o }),
    // ---- waiters
    waiterA: (o) => H('waiter', o), waiterK: (o) => H('waiterK', o),
    waiterB: (o) => H('waiter', { head: 'waiterK', palette: { hair: 0x6b4327, brow: 0x5a3820 }, iris: 0x4f7a8f, ...o }), waiterC: (o) => H('waiter', { head: 'cookC', scale: 0.97, ...o }),      // (the pass: between kitchen and hall)
    waiterR: (o) => H('waiter', { palette: { vest: 0x8f1722, apron: 0x9c1a26, string: 0x9c1a26 }, ...o }),
    waiterS: (o) => H('waiterK', { palette: { vest: 0x8f1722, apron: 0x9c1a26, string: 0x9c1a26 }, ...o }),
    waiterT: (o) => H('waiter', { head: 'cookC', palette: { vest: 0x8f1722, apron: 0x9c1a26, string: 0x9c1a26 }, ...o }),
    // ---- the hall
    lady: (o) => H('lady', o), nonna: (o) => H('nonna', o), gent: (o) => H('gent', o), elder: (o) => H('elder', o), baby: (o) => H('baby', o),
    ladyHat: (o) => H('ladyHat', o), manHat: (o) => H('manHat', o), uncle: (o) => H('uncle', o), youth: (o) => H('youth', o),
  };
}
/** everybody with a name of their own, in the order of the contact sheets */
export const EVERYBODY = ['chef', 'cookA', 'cookB', 'cookC', 'rosa', 'beppe', 'cookF', 'pastry', 'waiterA', 'waiterK', 'porter', 'cleaner', 'handA', 'handB', 'lady', 'gent', 'nonna', 'elder', 'youth', 'ladyHat', 'manHat', 'uncle', 'baby'];
