/* GeoWizard – levels, monsters and difficulty settings.
 * Each level is a valley of clearings ("zones"). Every zone has a spell shrine
 * (learn one new shape), some monsters, side paths with treasure, and a puzzle
 * gate at its exit. The last gate opens the boss arena. */
(function (root) {
  'use strict';
  const GW = root.GW = root.GW || {};

  GW.DIFFICULTY = {
    // puzzles: how many questions a gate asks; aggro: how far monsters notice you
    easy:   { hp: 0.7,  speed: 0.75, dmg: 0.5,  drawSlow: 0.3, bossHp: 0.65, pauseMs: 700,  aggro: 14, showIcons: true,  puzzles: 1 },
    medium: { hp: 1.0,  speed: 0.9,  dmg: 0.8,  drawSlow: 0.6, bossHp: 1.0,  pauseMs: 600,  aggro: 18, showIcons: true,  puzzles: 2 },
    hard:   { hp: 1.25, speed: 1.1,  dmg: 1.15, drawSlow: 1.0, bossHp: 1.3,  pauseMs: 500,  aggro: 21, showIcons: false, puzzles: 3 },
  };

  GW.MONSTERS = {
    blob:   { hp: 40,  speed: 2.4, dmg: 5,  rate: 1.6, fly: false },
    imp:    { hp: 60,  speed: 3.0, dmg: 7,  rate: 1.8, fly: false },
    bat:    { hp: 35,  speed: 3.8, dmg: 5,  rate: 1.3, fly: true },
    knight: { hp: 100, speed: 2.4, dmg: 9,  rate: 2.0, fly: false },
  };

  GW.LEVELS = [
    {
      theme: 'forest', subject: 'angles',
      name: { en: 'The Angle Woods', he: 'יער הזוויות' }, sub: 'lv1sub',
      spells: ['dagger', 'corner', 'wind'],
      zones: [{ blob: 2 }, { blob: 3, imp: 1 }, { blob: 3, imp: 2 }],
      pockets: ['blob', 'imp'],
      boss: { kind: 'treant', hp: 450, dmg: 10, name: { en: 'Thornback the Treant', he: 'קוצן העץ הענק' },
              minions: ['blob', 'blob'], weak: ['dagger', 'wind'] },
    },
    {
      theme: 'canyon', subject: 'lines',
      name: { en: 'Line Canyon', he: 'קניון הקווים' }, sub: 'lv2sub',
      spells: ['quake', 'rails', 'heal'],
      zones: [{ imp: 2, blob: 1 }, { imp: 2, bat: 2 }, { imp: 3, bat: 2 }],
      pockets: ['imp', 'bat'],
      boss: { kind: 'golem', hp: 650, dmg: 12, name: { en: 'Granite the Golem', he: 'גרניט הגולם' },
              minions: ['imp', 'bat'], weak: ['quake', 'rails', 'dagger'] },
    },
    {
      theme: 'peaks', subject: 'triangles',
      name: { en: 'Triangle Peaks', he: 'פסגות המשולשים' }, sub: 'lv3sub',
      spells: ['fireball', 'spear', 'rockslide', 'shards'],
      zones: [{ bat: 2, imp: 1 }, { bat: 2, imp: 2 }, { bat: 3, imp: 2 }, { bat: 3, imp: 2, blob: 1 }],
      pockets: ['bat', 'imp'],
      boss: { kind: 'wyvern', hp: 850, dmg: 13, name: { en: 'Frostwing the Wyvern', he: 'כנף-כפור הדרקון' },
              minions: ['bat', 'bat'], weak: ['fireball', 'spear', 'rockslide', 'shards'] },
    },
    {
      theme: 'castle', subject: 'quads',
      name: { en: 'Quadrilateral Castle', he: 'טירת המרובעים' }, sub: 'lv4sub',
      spells: ['icecube', 'door', 'diamond', 'mirror', 'volcano'],
      zones: [{ knight: 1, imp: 2 }, { knight: 2, bat: 2 }, { knight: 2, imp: 2 }, { knight: 2, imp: 2, bat: 1 }, { knight: 3, bat: 2 }],
      pockets: ['knight', 'imp', 'bat'],
      boss: { kind: 'sorcerer', hp: 1100, dmg: 15, name: { en: 'The Shadow Sorcerer', he: 'מכשף הצללים' },
              minions: ['knight', 'bat'], weak: ['icecube', 'door', 'diamond', 'volcano'] },
    },
  ];

  // spells known when level `li` starts (all spells of the earlier levels)
  // score: points for each kind of monster, a boss, and a treasure chest.
  // Harder difficulties multiply the points.
  GW.POINTS = { blob: 10, bat: 10, imp: 15, knight: 25, minion: 5, boss: 250, chest: 50 };
  GW.POINT_MULT = { easy: 1, medium: 1.5, hard: 2 };
  GW.spellsAtStart = li => GW.LEVELS.slice(0, li).flatMap(l => l.spells);
  GW.spellLevel = id => GW.LEVELS.findIndex(l => l.spells.includes(id));
  GW.SPELL_ORDER = GW.LEVELS.flatMap(l => l.spells);
})(window);
