// Phase 3 Slice 3b: remaining Bangalore remnants -> Mumbai (city.js, audio.js, hud.js, game.js)
const fs = require('fs');

function patch(f, edits) {
  let s = fs.readFileSync(f, 'utf8');
  for (const [oldText, newText] of edits) {
    const n = s.split(oldText).length - 1;
    if (n !== 1) { console.error('FAIL ' + f + ' x' + n + ': ' + oldText.slice(0, 80)); process.exit(1); }
    s = s.replace(oldText, newText);
  }
  fs.writeFileSync(f, s, 'utf8');
  console.log('patched ' + f);
}

// city.js — darshini interior actions + painted menu board
const cityEdits = [
  [
    'hint:`[E] Pay at the cash desk · filter coffee ₹20`',
    'hint:`[E] Pay at the cash desk · Irani chai ₹20`',
  ],
  [
    'hint:`[E] Filter coffee · ₹20`',
    'hint:`[E] Irani chai · ₹20`',
  ],
  [
    '[[`IDLI VADA`,`Idli Vada`,`45`],[`SET DOSA`,`Set Dosa`,`45`],[`MASALA DOSA`,`Masala Dosa`,`60`],[`PAV BHAJI`,`Pav Bhaji`,`70`],[`RAVA IDLI`,`Rava Idli`,`40`],[`PONGAL`,`Pongal`,`40`],[`IDLI`,`Idli (2)`,`30`],[`VADA`,`Medu Vade`,`25`],[`MISAL PAV`,`Misal Pav`,`40`],[`POHA`,`Poha`,`35`],[`COFFEE`,`Filter Coffee`,`20`],[`TEA`,`Tea`,`12`]]',
    '[[`IRANI CHAI`,`Irani Chai`,`20`],[`BRUN MASKA`,`Brun Maska`,`40`],[`KHARI BUN`,`Khari Bun`,`20`],[`MAWA CAKE`,`Mawa Cake`,`30`],[`PAV BHAJI`,`Pav Bhaji`,`70`],[`MISAL PAV`,`Misal Pav`,`40`],[`POHA`,`Poha`,`35`],[`VADA PAV`,`Vada Pav`,`15`],[`BUN MASKA`,`Bun Maska`,`30`],[`MASALA DOSA`,`Masala Dosa`,`60`],[`BHEL PURI`,`Bhel Puri`,`40`],[`CHAI`,`Cutting Chai`,`10`]]',
  ],
];

// audio.js — Kannada vendor cries -> Hindi/Mumbai
const audioEdits = [
  [
    'cry:[`Tender coconut! Elaneeru!`,`Soppu, soppu! Fresh soppu!`,`Hoovu, hoovu! Mallige!`]',
    'cry:[`Tender coconut! Nariyal pani!`,`Sabzi, sabzi! Fresh sabzi!`,`Phool, phool! Gajra!`]',
  ],
  [
    'cry:[`Next, next!`,`Ondu kaapi!`]',
    'cry:[`Next, next!`,`Ek chai, garam!`]',
  ],
];

// hud.js — tip text + stats label
const hudEdits = [
  [
    'eat at a darshini or tea stall',
    'eat at an Irani cafe or tea stall',
  ],
  [
    "{key:`coffee`,label:`Filter coffees`}",
    "{key:`coffee`,label:`Coffees bought`}",
  ],
];

// game.js — mission title, passport stamps + section, wallpaper name, soppu cries
const gameEdits = [
  [
    'title:`A Seat at the Darshini`',
    'title:`A Seat at Merwani\'s`',
  ],
  [
    'Tb=[{art:`UI-STAMP-07`,name:`Rava idli`,kn:``,re:/rava idli/i},{art:`UI-STAMP-01`,name:`Idli`,kn:``,re:/idli/i},{art:`UI-STAMP-02`,name:`Vada`,kn:``,re:/vada/i},{art:`UI-STAMP-03`,name:`Dosa`,kn:``,re:/dosa/i},{art:`UI-STAMP-04`,name:`Kesari bath`,kn:``,re:/kesari/i},{art:`UI-STAMP-05`,name:`Filter coffee`,kn:``,re:/filter coffee/i},{art:`UI-STAMP-06`,name:`Pongal`,kn:``,re:/pongal/i},{art:`UI-STAMP-08`,name:`Bisi bele bath`,kn:``,re:/bisi bele/i},{art:`UI-STAMP-09`,name:`Chow chow bath`,kn:``,re:/chow chow/i},{art:`UI-STAMP-10`,name:`Mangalore buns`,kn:``,re:/\\bbun/i}]',
    'Tb=[{art:`UI-STAMP-07`,name:`Irani chai`,kn:``,re:/irani chai/i},{art:`UI-STAMP-01`,name:`Brun maska`,kn:``,re:/brun/i},{art:`UI-STAMP-02`,name:`Vada pav`,kn:``,re:/vada/i},{art:`UI-STAMP-03`,name:`Misal pav`,kn:``,re:/misal/i},{art:`UI-STAMP-04`,name:`Pav bhaji`,kn:``,re:/pav bhaji/i},{art:`UI-STAMP-05`,name:`Cutting chai`,kn:``,re:/cutting/i},{art:`UI-STAMP-06`,name:`Mawa cake`,kn:``,re:/mawa/i},{art:`UI-STAMP-08`,name:`Bhel puri`,kn:``,re:/bhel/i},{art:`UI-STAMP-09`,name:`Kanda bhaji`,kn:``,re:/kanda/i},{art:`UI-STAMP-10`,name:`Bun maska`,kn:``,re:/bun maska/i}]',
  ],
  [
    'Jb(`Passport`,`Darshini dishes`)',
    'Jb(`Passport`,`Irani cafe dishes`)',
  ],
  [
    '`Filter coffee, stamp 1`',
    '`Irani chai, stamp 1`',
  ],
  [
    "{id:`UI-WALL-02`,name:`Filter kaapi`}",
    "{id:`UI-WALL-02`,name:`Irani coffee`}",
  ],
  [
    'r.cry=[`Soppu, soppu! Fresh soppu!`,`Tarkari, soppu! Beans, tomato!`]',
    'r.cry=[`Sabzi, sabzi! Fresh sabzi!`,`Tarkari, sabzi! Beans, tomato!`]',
  ],
];

patch('_source/city.js', cityEdits);
patch('vendor/city.js', cityEdits);
patch('_source/audio.js', audioEdits);
patch('vendor/audio.js', audioEdits);
patch('_source/hud.js', hudEdits);
patch('vendor/hud.js', hudEdits);
patch('_source/game.js', gameEdits);
patch('vendor/game.js', gameEdits);
console.log('done');
