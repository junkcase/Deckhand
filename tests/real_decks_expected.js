// The eleven real decks' Deck analysis, recorded by: node real_decks_baseline.test.js --record (checked by real_decks_baseline.test.js).
// A newly established baseline (Stage 2K-6-4), recorded from the app at the commit below; not the historical Stage 1–2C outputs.
// Both widths gave exactly this. Fields: weaknesses, notes, healthy role counts, categories, multi-role cards, the theme line,
// and the imbalance keys. Re-record only after an intended change to the analysis, and review the difference in git diff.
module.exports = {
  "recorded": {
    "commit": "3405c80c559675ec3abda6c49337a62e9f28ea2f",
    "appUnchangedFromCommit": true,
    "widths": [
      "computer 1280×900",
      "phone (Pixel 7)"
    ],
    "fields": [
      "weak",
      "notes",
      "healthy",
      "cats",
      "multi",
      "theme",
      "imbKeys"
    ]
  },
  "decks": {
    "krenko": {
      "weak": [
        "Few ramp sources: 4 ramp cards; the suggested range is 9–12. (2 cards that give mana once are not counted.) Cost reducers (3) aren't counted as ramp.",
        "Limited card draw: 6 card-draw sources; the suggested range is 9–12."
      ],
      "notes": [],
      "healthy": [
        "Land 35",
        "Removal 13",
        "Board wipe 2",
        "Protection 4"
      ],
      "cats": [
        "Creature type: Goblin: 39 cards/39 copies · en 14 · pay 30",
        "Tokens: 15 cards/15 copies · en 15 · pay 0",
        "Sacrifice: 11 cards/11 copies · en 6 · pay 5 · fodder 1",
        "Go-wide: 10 cards/10 copies · en 0 · pay 10",
        "Untap effects: 3 cards/3 copies · en 3 · pay 0",
        "Copy effects: 1 cards/1 copies · en 1 · pay 0",
        "Creature type: Shaman: 1 cards/1 copies · en 0 · pay 1",
        "Voltron: 1 cards/1 copies · en 1 · pay 0",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Graveyard: 0 cards/0 copies · en 0 · pay 0",
        "Lifegain: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Battle Cry Goblin",
        "General Kreat, the Boltbringer",
        "Kiki-Jiki, Mirror Breaker",
        "Mogg War Marshal",
        "Pashalik Mons",
        "Siege-Gang Commander",
        "Sting, the Glinting Dagger"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Goblins → Creature type: Goblin: 31 Goblin cards in the deck. 39 cards (39 copies): 14 enabling it, 30 rewarding it."
      ]
    },
    "mizzix": {
      "weak": [],
      "notes": [
        "Few lands: 34 lands; the suggested range is 35–38.",
        "Limited protection: 1 protection card; the suggested range is 2–6."
      ],
      "healthy": [
        "Ramp 10",
        "Card draw 22",
        "Removal 10",
        "Board wipe 4"
      ],
      "cats": [
        "Instants and sorceries: 20 cards/20 copies · en 4 · pay 17",
        "Graveyard: 6 cards/6 copies · en 0 · pay 6",
        "Copy effects: 4 cards/4 copies · en 4 · pay 0",
        "Counters: 2 cards/2 copies · en 2 · pay 0",
        "Tokens: 2 cards/2 copies · en 2 · pay 0",
        "Artifacts: 1 cards/1 copies · en 1 · pay 1",
        "Creature type: Shaman: 1 cards/1 copies · en 0 · pay 1",
        "Creature type: Wizard: 1 cards/1 copies · en 0 · pay 1",
        "Creature type: Otter: 0 cards/0 copies · en 0 · pay 0",
        "Untap effects: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Flux Channeler",
        "Mizzix's Mastery",
        "Mystic Retrieval",
        "Mystic Sanctuary",
        "Past in Flames",
        "Ral, Crackling Wit",
        "Storm-Kiln Artist",
        "Talrand, Sky Summoner",
        "Thousand-Year Storm"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Spellslinger → Instants and sorceries: 42 instants and sorceries in the deck. 20 cards (20 copies): 4 enabling it, 17 rewarding it."
      ]
    },
    "shorikai": {
      "weak": [],
      "notes": [
        "Few lands: 34 lands; the suggested range is 35–38.",
        "Limited protection: 1 protection card; the suggested range is 2–6."
      ],
      "healthy": [
        "Ramp 13",
        "Card draw 12",
        "Removal 8",
        "Board wipe 3"
      ],
      "cats": [
        "Artifacts: 32 cards/32 copies · en 10 · pay 27",
        "Untap effects: 7 cards/7 copies · en 7 · pay 0",
        "Tokens: 5 cards/5 copies · en 5 · pay 0",
        "Graveyard: 4 cards/4 copies · en 1 · pay 4",
        "Landfall: 4 cards/4 copies · en 3 · pay 1",
        "Sacrifice: 3 cards/3 copies · en 1 · pay 1 · fodder 1",
        "Enchantments: 2 cards/2 copies · en 0 · pay 2",
        "Copy effects: 1 cards/1 copies · en 1 · pay 0",
        "Counters: 1 cards/1 copies · en 1 · pay 0",
        "Voltron: 1 cards/1 copies · en 0 · pay 1",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Construct: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Pilot: 0 cards/0 copies · en 0 · pay 0",
        "Lifegain: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Cosima, God of the Voyage // The Omenkeel",
        "Emry, Lurker of the Loch",
        "Enlightened Tutor",
        "Katsumasa, the Animator",
        "Manifold Key",
        "Mechtitan Core",
        "Prodigy's Prototype",
        "Sai, Master Thopterist",
        "Salvation Engine",
        "Solemn Simulacrum",
        "Sram, Senior Edificer",
        "Thopter Spy Network",
        "Unwinding Clock",
        "Voltaic Key"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Vehicles → Artifacts: 13 Vehicles in the deck. 32 cards (32 copies): 10 enabling it, 27 rewarding it."
      ]
    },
    "teysa": {
      "weak": [
        "Limited protection: 0 protection cards; the suggested range is 2–6."
      ],
      "notes": [
        "Few lands: 34 lands; the suggested range is 35–38."
      ],
      "healthy": [
        "Ramp 15",
        "Card draw 12",
        "Removal 11",
        "Board wipe 3"
      ],
      "cats": [
        "Sacrifice: 41 cards/41 copies · en 13 · pay 23 · amp 1 · fodder 7",
        "Tokens: 15 cards/15 copies · en 14 · pay 1",
        "Lifegain: 8 cards/8 copies · en 8 · pay 0",
        "Graveyard: 5 cards/5 copies · en 0 · pay 5",
        "Artifacts: 3 cards/3 copies · en 3 · pay 0",
        "Go-wide: 1 cards/1 copies · en 0 · pay 1",
        "Landfall: 1 cards/1 copies · en 1 · pay 0",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Eldrazi: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Faerie: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Human: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Rogue: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Soldier: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Vampire: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Zombie: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Bastion of Remembrance",
        "Blood Artist",
        "Cruel Celebrant",
        "Doomed Traveler",
        "Drivnod, Carnage Dominus",
        "Elas il-Kor, Sadistic Pilgrim",
        "Elenda, the Dusk Rose",
        "Hallowed Spiritkeeper",
        "Hunted Witness",
        "Liliana, Dreadhorde General",
        "Marionette Apprentice",
        "Ministrant of Obligation",
        "Orzhov Enforcer",
        "Pawn of Ulamog",
        "Pitiless Plunderer",
        "Sephiroth, Fabled SOLDIER // Sephiroth, One-Winged Angel",
        "Sifter of Skulls",
        "Solemn Simulacrum",
        "Teysa, Orzhov Scion",
        "The Meathook Massacre",
        "Warren Soultrader",
        "Zulaport Cutthroat"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Aristocrats → Sacrifice: 41 cards (41 copies): 13 enabling it, 23 rewarding it."
      ]
    },
    "meren": {
      "weak": [],
      "notes": [
        "Few lands: 34 lands; the suggested range is 35–38."
      ],
      "healthy": [
        "Ramp 14",
        "Card draw 10",
        "Removal 16",
        "Board wipe 2",
        "Protection 2"
      ],
      "cats": [
        "Sacrifice: 24 cards/24 copies · en 10 · pay 12 · fodder 3",
        "Graveyard: 13 cards/13 copies · en 5 · pay 8",
        "Lifegain: 6 cards/6 copies · en 6 · pay 0",
        "Landfall: 4 cards/4 copies · en 4 · pay 0",
        "Counters: 3 cards/3 copies · en 3 · pay 0",
        "Tokens: 3 cards/3 copies · en 3 · pay 1",
        "Artifacts: 1 cards/1 copies · en 1 · pay 0",
        "Copy effects: 1 cards/1 copies · en 1 · pay 0",
        "Creature type: Human: 1 cards/1 copies · en 0 · pay 1",
        "Go-wide: 1 cards/1 copies · en 0 · pay 1",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Zombie: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Blood Artist",
        "Cauldron of Essence",
        "Haywire Mite",
        "Insidious Roots",
        "Liliana, Dreadhorde General",
        "Moldervine Reclamation",
        "Solemn Simulacrum",
        "Twilight Diviner",
        "Warren Soultrader",
        "Wight of the Reliquary",
        "Yawgmoth, Thran Physician",
        "Zulaport Cutthroat"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Reanimator → Graveyard: 13 cards (13 copies): 5 enabling it, 8 rewarding it."
      ]
    },
    "atraxa": {
      "weak": [],
      "notes": [
        "Few board wipes: 1 board wipe; the suggested range is 2–4."
      ],
      "healthy": [
        "Land 36",
        "Ramp 15",
        "Card draw 9",
        "Removal 7",
        "Protection 5"
      ],
      "cats": [
        "Counters: 34 cards/34 copies · en 30 · pay 5 · amp 5",
        "Landfall: 11 cards/11 copies · en 10 · pay 1",
        "Artifacts: 2 cards/2 copies · en 2 · pay 0",
        "Graveyard: 2 cards/2 copies · en 0 · pay 2",
        "Creature type: Phyrexian: 1 cards/1 copies · en 0 · pay 1",
        "Go-wide: 1 cards/1 copies · en 0 · pay 1",
        "Instants and sorceries: 1 cards/1 copies · en 0 · pay 1",
        "Tokens: 1 cards/1 copies · en 0 · pay 0 · amp 1",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Sacrifice: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Contaminant Grafter",
        "Doubling Season",
        "Evolution Sage",
        "Flux Channeler",
        "Tainted Observer",
        "Voidwing Hybrid"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Counters (+1/+1) → Counters: 34 cards (34 copies): 30 enabling it, 5 rewarding it."
      ]
    },
    "sythis": {
      "weak": [],
      "notes": [
        "Few lands: 34 lands; the suggested range is 35–38."
      ],
      "healthy": [
        "Ramp 15",
        "Card draw 9",
        "Removal 8",
        "Board wipe 2",
        "Protection 8"
      ],
      "cats": [
        "Enchantments: 23 cards/23 copies · en 0 · pay 23",
        "Lifegain: 7 cards/7 copies · en 6 · pay 1",
        "Voltron: 6 cards/6 copies · en 5 · pay 1",
        "Landfall: 5 cards/5 copies · en 4 · pay 1",
        "Tokens: 5 cards/5 copies · en 5 · pay 0",
        "Copy effects: 2 cards/2 copies · en 2 · pay 0",
        "Counters: 2 cards/2 copies · en 2 · pay 0",
        "Graveyard: 2 cards/2 copies · en 0 · pay 2",
        "Artifacts: 1 cards/1 copies · en 0 · pay 1",
        "Creature type: Spirit: 1 cards/1 copies · en 1 · pay 1",
        "Go-wide: 1 cards/1 copies · en 0 · pay 1",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Cat: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Cleric: 0 cards/0 copies · en 0 · pay 0",
        "Sacrifice: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Ajani's Chosen",
        "Archon of Sun's Grace",
        "Calix, Guided by Fate",
        "Composer of Spring",
        "Courser of Kruphix",
        "Enlightened Tutor",
        "Ethereal Armor",
        "Hallowed Haunting",
        "Heliod, Sun-Crowned",
        "Herald of the Pantheon",
        "Sigil of the Empty Throne"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Enchantments → Enchantments: 42 enchantments in the deck. 23 cards (23 copies): 23 rewarding it."
      ]
    },
    "tatyova": {
      "weak": [
        "Limited card draw: 6 card-draw sources; the suggested range is 9–12.",
        "Little removal: 4 removal cards; the suggested range is 7–10."
      ],
      "notes": [
        "Few board wipes: 1 board wipe; the suggested range is 2–4.",
        "Limited protection: 1 protection card; the suggested range is 2–6."
      ],
      "healthy": [
        "Land 39",
        "Ramp 36"
      ],
      "cats": [
        "Landfall: 48 cards/48 copies · en 38 · pay 13 · amp 1",
        "Graveyard: 8 cards/8 copies · en 2 · pay 8",
        "Tokens: 5 cards/5 copies · en 5 · pay 0",
        "Lifegain: 3 cards/3 copies · en 3 · pay 0",
        "Artifacts: 1 cards/1 copies · en 1 · pay 0",
        "Copy effects: 1 cards/1 copies · en 1 · pay 0",
        "Counters: 1 cards/1 copies · en 1 · pay 0",
        "Instants and sorceries: 1 cards/1 copies · en 0 · pay 1",
        "Untap effects: 1 cards/1 copies · en 1 · pay 0",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Beast: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Elemental: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Insect: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Plant: 0 cards/0 copies · en 0 · pay 0",
        "Sacrifice: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Ancient Greenwarden",
        "Avenger of Zendikar",
        "Brokers Hideout",
        "Courser of Kruphix",
        "Druid Class",
        "Icetill Explorer",
        "Mystic Sanctuary",
        "Rampaging Baloths",
        "Retreat to Coralhelm",
        "Scute Swarm",
        "Tireless Provisioner",
        "Wrenn and Seven",
        "Zendikar's Roil"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Landfall → Landfall: 48 cards (48 copies): 38 enabling it, 13 rewarding it."
      ]
    },
    "wyleth": {
      "weak": [
        "Few ramp sources: 6 ramp cards; the suggested range is 9–12. Cost reducers (1) aren't counted as ramp.",
        "Limited card draw: 4 card-draw sources; the suggested range is 9–12."
      ],
      "notes": [],
      "healthy": [
        "Land 35",
        "Removal 8",
        "Board wipe 2",
        "Protection 10"
      ],
      "cats": [
        "Voltron: 41 cards/41 copies · en 38 · pay 7",
        "Graveyard: 3 cards/3 copies · en 0 · pay 3",
        "Artifacts: 2 cards/2 copies · en 0 · pay 2",
        "Lifegain: 2 cards/2 copies · en 2 · pay 0",
        "Untap effects: 2 cards/2 copies · en 2 · pay 0",
        "Creature type: Samurai: 1 cards/1 copies · en 0 · pay 1",
        "Creature type: Warrior: 1 cards/1 copies · en 0 · pay 1",
        "Enchantments: 1 cards/1 copies · en 0 · pay 1",
        "Landfall: 1 cards/1 copies · en 1 · pay 0",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Counters: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Danitha Capashen, Paragon",
        "Forge Anew",
        "Mantle of the Ancients",
        "Puresteel Paladin",
        "Sram, Senior Edificer",
        "Sword of Feast and Famine",
        "Sword of the Animist"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Equipment → Voltron: 20 Equipment in the deck. 41 cards (41 copies): 38 enabling it, 7 rewarding it."
      ]
    },
    "brago": {
      "weak": [
        "Few lands: 34 lands; the suggested range is 35–38.",
        "Little removal: 6 removal cards; the suggested range is 7–10."
      ],
      "notes": [],
      "healthy": [
        "Ramp 9",
        "Card draw 15",
        "Board wipe 3",
        "Protection 3"
      ],
      "cats": [
        "Blink: 36 cards/36 copies · en 15 · pay 23 · amp 3",
        "Artifacts: 2 cards/2 copies · en 1 · pay 1",
        "Graveyard: 2 cards/2 copies · en 0 · pay 2",
        "Instants and sorceries: 2 cards/2 copies · en 0 · pay 2",
        "Tokens: 2 cards/2 copies · en 2 · pay 0",
        "Untap effects: 2 cards/2 copies · en 2 · pay 0",
        "Copy effects: 1 cards/1 copies · en 1 · pay 0",
        "Counters: 1 cards/1 copies · en 1 · pay 0",
        "Landfall: 1 cards/1 copies · en 1 · pay 0",
        "Lifegain: 1 cards/1 copies · en 1 · pay 0",
        "Creature type: Bird: 0 cards/0 copies · en 0 · pay 0",
        "Sacrifice: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Aether Channeler",
        "Archaeomancer",
        "Cloud of Faeries",
        "Cloudblazer",
        "Displacer Kitten",
        "Peregrine Drake",
        "Solemn Simulacrum",
        "Sun Titan",
        "Tribute Mage",
        "Whirler Rogue"
      ],
      "imbKeys": [],
      "theme": [
        "Your theme Blink → Blink: 36 cards (36 copies): 15 enabling it, 23 rewarding it."
      ]
    },
    "lathril": {
      "weak": [
        "Little removal: 6 removal cards; the suggested range is 7–10."
      ],
      "notes": [
        "Few lands: 34 lands; the suggested range is 35–38."
      ],
      "healthy": [
        "Ramp 18",
        "Card draw 9",
        "Board wipe 2",
        "Protection 5"
      ],
      "cats": [
        "Creature type: Elf: 34 cards/34 copies · en 9 · pay 33",
        "Tokens: 9 cards/9 copies · en 8 · pay 0 · amp 1",
        "Go-wide: 6 cards/6 copies · en 0 · pay 6",
        "Lifegain: 5 cards/5 copies · en 5 · pay 0",
        "Sacrifice: 5 cards/5 copies · en 0 · pay 4 · fodder 1",
        "Counters: 4 cards/4 copies · en 3 · pay 0 · amp 1",
        "Graveyard: 3 cards/3 copies · en 0 · pay 3",
        "Untap effects: 3 cards/3 copies · en 3 · pay 0",
        "Voltron: 1 cards/1 copies · en 1 · pay 0",
        "Blink: 0 cards/0 copies · en 0 · pay 0",
        "Creature type: Warrior: 0 cards/0 copies · en 0 · pay 0",
        "Landfall: 0 cards/0 copies · en 0 · pay 0"
      ],
      "multi": [
        "Crown of Skemfar",
        "Doubling Season",
        "Moldervine Reclamation",
        "Morcant's Loyalist",
        "Prowess of the Fair",
        "Tyvar Kell",
        "Wolverine Riders"
      ],
      "imbKeys": [
        "sacrifice"
      ],
      "theme": [
        "Your theme Elves → Creature type: Elf: 34 Elf cards in the deck. 34 cards (34 copies): 9 enabling it, 33 rewarding it."
      ]
    }
  }
};
