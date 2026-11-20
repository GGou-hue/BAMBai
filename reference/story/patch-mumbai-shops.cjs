// Phase 3 Slice 3: Mumbai-ize shops, chatter, murals, dog names (menus.js + game.js)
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

// ---- menus.js: shop catalog ----
const menuEdits = [
  // 1. Merwani's Irani Darshini -> Merwani Irani Cafe (Irani chai / brun maska / mawa cake)
  [
    '{id:`ooru`,name:`Merwani\'s Irani Darshini`,kind:`coffee`,place:`darshini`,stamp:!0,menu:[[`Filter coffee`,20],[`Kesari bath`,35],[`Pongal`,30]],lines:[`Token for you, coffee. System, sir.`,`Filter coffee, strong? Just a moment.`,`Sugar? Ma\'am, it\'s free.`,`Hot coffee, coming right up.`]}',
    '{id:`ooru`,name:`Merwani Irani Cafe`,kind:`coffee`,place:`darshini`,stamp:!0,menu:[[`Irani chai`,20],[`Brun maska`,40],[`Mawa cake`,30]],lines:[`Token, chai, biscuits. System, sir.`,`Chai strong? Just a moment.`,`Sugar? Ma\'am, it\'s free.`,`Hot chai, coming right up.`]}',
  ],
  // 2. Kaapi Katte -> Moti Haar Tapri (cutting chai / vada pav / kanda bhaji)
  [
    '{id:`kaapiKatte`,name:`Kaapi Katte`,kind:`coffee`,at:p(m.kaapiKatte),stamp:!0,menu:[[`Filter coffee`,15],[`Rava idli`,35],[`Vada`,25]],lines:[`Fresh decoction, served hot. Here you go.`,`First time? Welcome, respect the coffee.`,`Steel tumbler for you. Paper cup for tourists.`]}',
    '{id:`kaapiKatte`,name:`Moti Haar Tapri`,kind:`coffee`,at:p(m.kaapiKatte),stamp:!0,menu:[[`Cutting chai`,10],[`Vada pav`,15],[`Kanda bhaji`,20]],lines:[`Fresh adrak chai, served hot. Here you go.`,`First time? Welcome. Respect the chai.`,`Glass tumbler for you. Paper cup for tourists.`]}',
  ],
  // 3. Benne Corner Darshini -> Misal Corner (Maharashtrian)
  [
    '{id:`benneCorner`,name:`Benne Corner Darshini`,kind:`coffee`,at:p(m.benneCorner),stamp:!0,menu:[[`Filter coffee`,20],[`Benne idli`,40],[`Bisi bele bath`,50]],lines:[`Extra butter? Butter\'s on me, buddy.`,`Need a seat? No chairs available. Darshini rules.`,`Coffee and idli. Ten minutes. Fast.`]}',
    '{id:`benneCorner`,name:`Misal Corner`,kind:`coffee`,at:p(m.benneCorner),stamp:!0,menu:[[`Misal pav`,50],[`Sabudana khichdi`,40],[`Kanda bhaji`,25]],lines:[`Extra tarri? Tarri\'s on me, buddy.`,`Need a seat? Stand and eat. Mumbai rules.`,`Misal and pav. Ten minutes. Fast.`]}',
  ],
  // 4. Tea stall: by-two -> cutting, bun jam -> bun maska
  [
    'menu:[[`By-two chai`,10],[`Bun with jam`,15]]',
    'menu:[[`Cutting chai`,10],[`Bun maska`,20]]',
  ],
  // 5. 5th Block food street -> Khau Galli (Mumbai menu)
  [
    '{id:`foodStreet`,name:`5th Block food street`,kind:`snack`,place:`foodStreet`,menu:[[`Masala puri`,40],[`Gobi Manchurian`,60],[`Cheese masala dosa`,70],[`Bhel puri`,30]],lines:[`Extra spicy? You from another city? I will give you medium.`,`Gobi dry or gravy? Dry. Correct answer.`,`Eat it here, buddy. The real flavor is in the heat.`,`Plate is paper, taste is silver.`]}',
    '{id:`foodStreet`,name:`Khau Galli`,kind:`snack`,place:`foodStreet`,menu:[[`Vada pav`,15],[`Pav bhaji`,70],[`Bhel puri`,40],[`Kanda bhaji`,30]],lines:[`Extra spicy? You from another city? I will give you medium.`,`Extra dry bhaji with the pav? Dry. Correct answer.`,`Eat it here, buddy. The real flavor is in the heat.`,`Plate is paper, taste is silver.`]}',
  ],
  // chatter: Bangalore remnants -> Mumbai
  [
    '[`Student`,`Tried the Benne dosa in Fifth Block? Life changing. Arteries also changing.`]',
    '[`Student`,`Tried the vada pav outside CST? Life changing. Arteries also changing.`]',
  ],
  [
    '[`Office-goer`,`What is this "by-two"? Half coffee? Okay, one by-two, please. Great!`]',
    '[`Office-goer`,`What is this "cutting"? Half chai? Okay, one cutting, please. Great!`]',
  ],
  [
    '[`Founder`,`We are building an app for filter coffee in ten minutes. The name is... Darshini. It already exists.`]',
    '[`Founder`,`We are building an app for cutting chai in ten minutes. The name is... Tapri. It already exists.`]',
  ],
  [
    '[`Office-goer`,`Waiter, one masala dosa! And one coffee. One coffee! Yes!`]',
    '[`Office-goer`,`Boss, one pav bhaji! And one chaas. One chaas! Yes!`]',
  ],
  [
    '[`Office-goer`,`Jaggery in the sambar? I am telling my wife, nobody will believe me.`]',
    '[`Office-goer`,`Extra tarri in the misal? I am telling my wife, nobody will believe me.`]',
  ],
  // dog names: Kannada -> Mumbai
  [
    'Se=[`Kariya`,`Rocky`,`Tommy`,`Brownie`,`Raja`,`Jimmy`,`Kencha`,`Moti`]',
    'Se=[`Kaalu`,`Rocky`,`Tommy`,`Brownie`,`Raja`,`Jimmy`,`Sheru`,`Moti`]',
  ],
  // murals: Bangalore icons -> Mumbai
  [
    '{id:`kaapi`,title:`Kaapi Kranti`,theme:`coffee`',
    '{id:`kaapi`,title:`Irani Cafe`,theme:`coffee`',
  ],
  [
    '{id:`mallige`,title:`Mallige`,theme:`jasmine`',
    '{id:`mallige`,title:`Mogra`,theme:`jasmine`',
  ],
  [
    '{id:`auto`,title:`Auto Raja`,theme:`auto`',
    '{id:`auto`,title:`Meter Down`,theme:`auto`',
  ],
  [
    '{id:`raintree`,title:`Rain Tree Sabha`,theme:`tree`',
    '{id:`raintree`,title:`Banyan Sabha`,theme:`tree`',
  ],
];

// ---- game.js: hardcoded shop hint (By-two chai / Filter coffee) -> use menu item ----
const gameEdits = [
  [
    'hint:`[E] ${e.kind===`snack`?`Order a snack`:e.kind===`chai`?`By-two chai · ₹10`:`Filter coffee · ₹${e.menu[0][1]}`}`',
    'hint:`[E] ${e.kind===`snack`?`Order a snack`:`${e.menu[0][0]} · ₹${e.menu[0][1]}`}`',
  ],
];

patch('_source/menus.js', menuEdits);
patch('vendor/menus.js', menuEdits);
patch('_source/game.js', gameEdits);
patch('vendor/game.js', gameEdits);
console.log('done');
