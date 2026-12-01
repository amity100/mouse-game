// THE CAST: role -> ElevenLabs library voice + settings. Re-voicing a role = change its line here, then
//   node tools/audio/gen.mjs            (only the clips whose voice / settings / text changed are generated again)
// All voices are public ElevenLabs library voices used by voice_id (nothing is added to the account's voice slots).
// A role may list several voices: its takes cycle through them (take 1 -> voices[0], take 2 -> voices[1], ...).
export const TTS_MODEL = 'eleven_v3';
const S = { stability: 0.35, similarity_boost: 0.8 };      // v3: low stability = more acted, more variety between takes

export const CAST = {
  chef: { voices: [{ id: 'J098KweijcPPrlgo1irz', name: 'Corrado Noventa' }], settings: S },        // mature, deep, rough (sample chef_A). alt: UlwxMDtxqMDYmG6pk2q6 (Luca Brasi, chef_B)
  cook: { voices: [{ id: 'f8NAZK1ciwrVujah7clz', name: 'Valerio' }], settings: S },                // Roman accent
  woman: { voices: [{ id: 'ZzFXkjuO1rPntDj6At5C', name: 'Roberta' }], settings: S },               // young, Roman accent
  waiter: { voices: [{ id: 'nH7uLS5UdEnvKEOAXtlQ', name: 'Vittorio' }, { id: 'ImsA1Fn5TNc843fFdz99', name: 'Davide' }], settings: S },   // friendly Milanese + young, spontaneous
  handA: { voices: [{ id: 'ts9siqBZkKbGEMralWeB', name: 'Marcello' }], settings: S },              // the big loud kitchen hand (alt: TdZgLZ1h5vbFJrgh8QqK Vito Pepe)
  handB: { voices: [{ id: 't3hJ92dgZhDVtsff084B', name: 'Chris Basetta' }], settings: S },         // the small, young, frightened one (alt: GOAZNavLupajyL3YafaD Francesco)
};
