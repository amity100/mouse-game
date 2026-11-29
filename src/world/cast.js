// Casting: who works in this kitchen.
import { Human } from './human.js';

export const CAST = {
  chef: () => new Human({ hat: 'toque', tall: 1.25, mustache: 0x23150e, hair: 0x23150e, brows: 0x23150e, belly: 1.5, scarf: 0xc8231f, apron: 0xf6f3ee, pants: 0x3d4350, skin: 0xf1c4a6, nose: 1.25, scale: 1.08 }),
  cookA: () => new Human({ hat: 'cap', hair: 0x4a2c16, brows: 0x4a2c16, belly: 1.05, apron: 0x2f6b46, pants: 0x1f2126, skin: 0xe8b596 }),
  cookB: () => new Human({ hat: 'bandana', hatColor: 0x2f6fb3, hair: 0x1b1310, brows: 0x1b1310, mustache: null, belly: 1.25, apron: 0xb8261b, pants: 0x1f2126, skin: 0xcf9a78, scale: 0.96 }),
  cookC: () => new Human({ hat: 'cap', hair: 0xb08a4a, brows: 0x8a6a36, belly: 1.0, apron: 0xf3f0ea, pants: 0x2b2e36, skin: 0xf6d2b8, scale: 1.02, nose: 0.9 }),
  waiterA: () => new Human({ hat: 'hair', hair: 0x1b1310, brows: 0x1b1310, mustache: 0x1b1310, belly: 1.0, jacket: 0x1b1b20, buttonColor: 0xcaa24a, apron: 0x1b1b20, pants: 0x121214, skin: 0xe8b596, sleeves: 'long', scarf: 0xb8261b }),
  waiterB: () => new Human({ hat: 'hair', hair: 0x7a3d1c, brows: 0x7a3d1c, belly: 1.15, jacket: 0xf3f0ea, apron: 0x121214, pants: 0x121214, skin: 0xf6d2b8, sleeves: 'long', scale: 0.97 }),
  waiterC: () => new Human({ hat: 'bald', hair: 0x55504a, brows: 0x55504a, mustache: 0x55504a, belly: 1.3, jacket: 0x7a1f1a, buttonColor: 0xcaa24a, apron: null, pants: 0x121214, skin: 0xf1c4a6, sleeves: 'long', scale: 1.03 }),
  handA: () => new Human({ hat: 'bandana', hatColor: 0x2b2e36, hair: 0x1b1310, brows: 0x1b1310, belly: 1.35, jacket: 0x9aa7ad, buttons: false, apron: 0x4a3b2c, pants: 0x30343c, skin: 0xcf9a78, scale: 1.05, nose: 1.15 }),
  handB: () => new Human({ hat: 'cap', hatColor: 0x30343c, hair: 0x8a3d14, brows: 0x8a3d14, mustache: 0x8a3d14, belly: 0.95, jacket: 0x9aa7ad, buttons: false, apron: 0x4a3b2c, pants: 0x30343c, skin: 0xf6d2b8, scale: 0.98, nose: 0.95 }),
};
