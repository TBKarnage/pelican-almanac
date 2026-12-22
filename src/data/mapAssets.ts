import type { FarmProfile, MapCategory } from '../types/stardew';

export type FarmType = FarmProfile['farmType'];

export interface FarmMapAsset {
  farmType: FarmType;
  shortLabel: string;
  worldMap: string;
  icon: string;
}

export const FARM_MAP_ASSETS: Record<FarmType, FarmMapAsset> = {
  Standard: {
    farmType: 'Standard',
    shortLabel: 'Standard',
    worldMap: '/assets/map/world/valley-standard.png',
    icon: '/assets/map/icons/farm-standard.png',
  },
  Meadowlands: {
    farmType: 'Meadowlands',
    shortLabel: 'Meadowlands',
    worldMap: '/assets/map/world/valley-meadowlands.png',
    icon: '/assets/map/icons/farm-meadowlands.png',
  },
  Forest: {
    farmType: 'Forest',
    shortLabel: 'Forest',
    worldMap: '/assets/map/world/valley-forest.png',
    icon: '/assets/map/icons/farm-forest.png',
  },
  Riverland: {
    farmType: 'Riverland',
    shortLabel: 'Riverland',
    worldMap: '/assets/map/world/valley-riverland.png',
    icon: '/assets/map/icons/farm-riverland.png',
  },
  'Hill-top': {
    farmType: 'Hill-top',
    shortLabel: 'Hill-top',
    worldMap: '/assets/map/world/valley-hilltop.png',
    icon: '/assets/map/icons/farm-hilltop.png',
  },
  Wilderness: {
    farmType: 'Wilderness',
    shortLabel: 'Wilderness',
    worldMap: '/assets/map/world/valley-wilderness.png',
    icon: '/assets/map/icons/farm-wilderness.png',
  },
  'Four Corners': {
    farmType: 'Four Corners',
    shortLabel: '4 Corners',
    worldMap: '/assets/map/world/valley-four-corners.png',
    icon: '/assets/map/icons/farm-four-corners.png',
  },
  Beach: {
    farmType: 'Beach',
    shortLabel: 'Beach',
    worldMap: '/assets/map/world/valley-beach.png',
    icon: '/assets/map/icons/farm-beach.png',
  },
};

export const FARM_TYPE_ORDER: FarmType[] = [
  'Standard',
  'Meadowlands',
  'Forest',
  'Four Corners',
  'Riverland',
  'Hill-top',
  'Wilderness',
  'Beach',
];

export const WORLD_MAP_ASSETS = {
  gingerIsland: '/assets/map/world/ginger-island.png',
  islandInset: '/assets/map/world/island-inset.png',
  valleyInset: '/assets/map/world/valley-inset.png',
  mapTabIcon: '/assets/map/icons/map-tab.png',
  goldenWalnutIcon: '/assets/map/icons/golden-walnut.png',
  stardropIcon: '/assets/map/icons/stardrop.png',
};

export const CATEGORY_SPRITES: Record<MapCategory, string> = {
  Shop: '/assets/map/icons/gold.png',
  Residence: '/assets/map/icons/player.png',
  Fishing: '/assets/map/icons/fishing.png',
  Foraging: '/assets/map/icons/foraging.png',
  Mining: '/assets/map/icons/mining.png',
  Landmark: '/assets/map/icons/stardrop.png',
  Transport: '/assets/map/icons/railroad.png',
};

export const PIN_SPRITES: Record<string, string> = {
  // Valley
  farm: '/assets/map/icons/farm-standard.png',
  'bus-stop': '/assets/map/icons/railroad.png',
  backwoods: '/assets/map/icons/foraging.png',
  'robins-carpentry': '/assets/map/npcs/robin.png',
  'linus-tent': '/assets/map/npcs/linus.png',
  'railroad-spa': '/assets/map/icons/spa.png',
  'mountain-lake': '/assets/map/icons/legend.png',
  'the-mines': '/assets/map/icons/mines.png',
  'adventurers-guild': '/assets/map/npcs/marlon.png',
  'the-quarry': '/assets/map/icons/quarry.png',
  'witchs-swamp': '/assets/map/icons/void-salmon.png',
  'bookseller-hill': '/assets/map/icons/bookseller.png',
  'community-center': '/assets/map/icons/bundle.png',
  'pierres-store': '/assets/map/npcs/pierre.png',
  'harveys-clinic': '/assets/map/npcs/harvey.png',
  'town-square': '/assets/map/icons/festivals.png',
  'stardrop-saloon': '/assets/map/npcs/gus.png',
  jojamart: '/assets/map/icons/joja-cola.png',
  blacksmith: '/assets/map/npcs/clint.png',
  museum: '/assets/map/npcs/gunther.png',
  'mayors-manor': '/assets/map/npcs/lewis.png',
  'sam-house': '/assets/map/npcs/sam.png',
  'emily-haley-house': '/assets/map/npcs/emily.png',
  'trailer-pam-house': '/assets/map/npcs/penny.png',
  'the-beach': '/assets/map/icons/hook.png',
  'willys-shop': '/assets/map/npcs/willy.png',
  'elliotts-cabin': '/assets/map/npcs/elliott.png',
  'tide-pools': '/assets/map/icons/crimsonfish.png',
  'the-sewers': '/assets/map/npcs/krobus.png',
  'leahs-cottage': '/assets/map/npcs/leah.png',
  'marnies-ranch': '/assets/map/npcs/marnie.png',
  'cindersap-forest': '/assets/map/icons/traveling-cart.png',
  'giant-stump': '/assets/map/icons/hardwood.png',
  'forest-river': '/assets/map/icons/abandoned-house.png',
  'forest-pond': '/assets/map/icons/glacierfish.png',
  'secret-woods': '/assets/map/icons/fiddlehead-fern.png',
  'wizard-tower': '/assets/map/npcs/wizard.png',
  'desert-oasis': '/assets/map/npcs/sandy.png',
  'skull-cavern': '/assets/map/icons/skull-key.png',
  'desert-trader': '/assets/map/icons/staircase.png',
  // Ginger Island
  'island-south': '/assets/map/icons/golden-walnut.png',
  'island-field-office': '/assets/map/npcs/professor-snail.png',
  'island-north': '/assets/map/icons/golden-coconut.png',
  'volcano-dungeon': '/assets/map/icons/cinder-shard.png',
  'island-west': '/assets/map/icons/pineapple.png',
  'qi-walnut-room': '/assets/map/npcs/mr-qi.png',
  'birdies-hut': '/assets/map/npcs/birdie.png',
  'island-east': '/assets/map/npcs/leo.png',
  'pirate-cove': '/assets/map/icons/stingray.png',
};

export const PIN_PREVIEW_IMAGES: Record<string, string> = {
  farm: '/assets/map/locations/farm.webp',
  'bus-stop': '/assets/map/locations/bus-stop.webp',
  backwoods: '/assets/map/locations/backwoods.webp',
  'robins-carpentry': '/assets/map/locations/robins-carpentry.webp',
  'linus-tent': '/assets/map/locations/linus-tent.webp',
  'railroad-spa': '/assets/map/locations/railroad-spa.webp',
  'mountain-lake': '/assets/map/locations/mountain-lake.webp',
  'the-mines': '/assets/map/locations/the-mines.webp',
  'adventurers-guild': '/assets/map/locations/adventurers-guild.webp',
  'the-quarry': '/assets/map/locations/the-quarry.webp',
  'witchs-swamp': '/assets/map/locations/witchs-swamp.webp',
  'bookseller-hill': '/assets/map/locations/bookseller-hill.webp',
  'community-center': '/assets/map/locations/community-center.webp',
  'pierres-store': '/assets/map/locations/pierres-store.webp',
  'harveys-clinic': '/assets/map/locations/harveys-clinic.webp',
  'town-square': '/assets/map/locations/town-square.webp',
  'stardrop-saloon': '/assets/map/locations/stardrop-saloon.webp',
  jojamart: '/assets/map/locations/jojamart.webp',
  blacksmith: '/assets/map/locations/blacksmith.webp',
  museum: '/assets/map/locations/museum.webp',
  'mayors-manor': '/assets/map/locations/mayors-manor.webp',
  'sam-house': '/assets/map/locations/sam-house.webp',
  'emily-haley-house': '/assets/map/locations/emily-haley-house.webp',
  'trailer-pam-house': '/assets/map/locations/trailer-pam-house.webp',
  'the-beach': '/assets/map/locations/the-beach.webp',
  'willys-shop': '/assets/map/locations/willys-shop.webp',
  'elliotts-cabin': '/assets/map/locations/elliotts-cabin.webp',
  'tide-pools': '/assets/map/locations/tide-pools.webp',
  'the-sewers': '/assets/map/locations/the-sewers.webp',
  'leahs-cottage': '/assets/map/locations/leahs-cottage.webp',
  'marnies-ranch': '/assets/map/locations/marnies-ranch.webp',
  'cindersap-forest': '/assets/map/locations/cindersap-forest.webp',
  'giant-stump': '/assets/map/locations/giant-stump.webp',
  'forest-river': '/assets/map/locations/forest-river.webp',
  'forest-pond': '/assets/map/locations/forest-pond.webp',
  'secret-woods': '/assets/map/locations/secret-woods.webp',
  'wizard-tower': '/assets/map/locations/wizard-tower.webp',
  'desert-oasis': '/assets/map/locations/desert-oasis.webp',
  'skull-cavern': '/assets/map/locations/skull-cavern.webp',
  'desert-trader': '/assets/map/locations/desert-trader.webp',
  'island-south': '/assets/map/locations/island-south.webp',
  'island-field-office': '/assets/map/locations/island-field-office.webp',
  'island-north': '/assets/map/locations/island-north.webp',
  'volcano-dungeon': '/assets/map/locations/volcano-dungeon.webp',
  'island-west': '/assets/map/locations/island-west.webp',
  'qi-walnut-room': '/assets/map/locations/qi-walnut-room.webp',
  'birdies-hut': '/assets/map/locations/birdies-hut.webp',
  'island-east': '/assets/map/locations/island-east.webp',
  'pirate-cove': '/assets/map/locations/pirate-cove.webp',
};

const NPC_SLUGS: Record<string, string> = {
  abigail: 'abigail',
  alex: 'alex',
  birdie: 'birdie',
  caroline: 'caroline',
  clint: 'clint',
  demetrius: 'demetrius',
  dwarf: 'dwarf',
  elliott: 'elliott',
  emily: 'emily',
  evelyn: 'evelyn',
  george: 'george',
  gil: 'gil',
  gunther: 'gunther',
  gus: 'gus',
  haley: 'haley',
  harvey: 'harvey',
  jas: 'jas',
  jodi: 'jodi',
  kent: 'kent',
  krobus: 'krobus',
  leah: 'leah',
  leo: 'leo',
  lewis: 'lewis',
  linus: 'linus',
  marlon: 'marlon',
  marnie: 'marnie',
  maru: 'maru',
  'mr. qi': 'mr-qi',
  pam: 'pam',
  penny: 'penny',
  pierre: 'pierre',
  'professor snail': 'professor-snail',
  robin: 'robin',
  sam: 'sam',
  sandy: 'sandy',
  sebastian: 'sebastian',
  shane: 'shane',
  vincent: 'vincent',
  willy: 'willy',
  wizard: 'wizard',
};

export function getNpcIconUrl(name: string): string | null {
  const slug = NPC_SLUGS[name.trim().toLowerCase()];
  return slug ? `/assets/map/npcs/${slug}.png` : null;
}

export function getPinSpriteUrl(pinId: string, category: MapCategory, farmType: FarmType): string {
  if (pinId === 'farm') {
    return FARM_MAP_ASSETS[farmType]?.icon ?? FARM_MAP_ASSETS.Standard.icon;
  }
  return PIN_SPRITES[pinId] ?? CATEGORY_SPRITES[category];
}
