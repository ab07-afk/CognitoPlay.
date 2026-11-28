export type LetterState = 'correct' | 'present' | 'absent' | 'empty';

export interface WordleTarget {
  word: string;
  clue: string;
}

export const WORDLE_TARGETS: WordleTarget[] = [
  { word: 'CRANE', clue: 'Tall wading bird or construction lift' },
  { word: 'SPARK', clue: 'Tiny fiery flash or sudden inspiration' },
  { word: 'BRAVE', clue: 'Showing courage in the face of fear' },
  { word: 'PLANT', clue: 'Living organism with roots and leaves' },
  { word: 'ORBIT', clue: 'Curved path around a star or planet' },
  { word: 'FLAME', clue: 'Glowing hot gas of a burning fire' },
  { word: 'STONE', clue: 'Hard mineral matter from rock' },
  { word: 'CHARM', clue: 'Delightful quality or small lucky trinket' },
  { word: 'PRISM', clue: 'Glass block that splits light into rainbows' },
  { word: 'QUEST', clue: 'Long journey in search of a goal' },
  { word: 'SWIFT', clue: 'Moving with great speed and grace' },
  { word: 'FROST', clue: 'Thin icy crystals formed on cold mornings' },
  { word: 'GLIDE', clue: 'Move smoothly and effortlessly through air' },
  { word: 'MAPLE', clue: 'Tree famed for autumn leaves and syrup' },
  { word: 'CHESS', clue: 'Classic strategy board game of kings' },
  { word: 'PIXEL', clue: 'Smallest single dot of a digital image' },
  { word: 'CORAL', clue: 'Colorful marine reef structure' },
  { word: 'TRACK', clue: 'Path laid down for racing or trains' },
  { word: 'CLOUD', clue: 'Visible mass of condensed water vapor' },
  { word: 'TIGER', clue: 'Striped apex cat native to Asia' },
  { word: 'OCEAN', clue: 'Vast body of salt water covering Earth' },
  { word: 'SMART', clue: 'Quick-witted and well-informed' },
  { word: 'CROWN', clue: 'Circular royal headpiece of gold' },
  { word: 'PEARL', clue: 'Lustrous sphere formed inside an oyster' },
  { word: 'STEAM', clue: 'Hot invisible vapor of boiling water' },
  { word: 'BLAZE', clue: 'Very large or fiercely burning fire' },
  { word: 'RIVER', clue: 'Large natural stream flowing to the sea' },
  { word: 'SLATE', clue: 'Fine-grained blue-gray metamorphic rock' },
  { word: 'TRACE', clue: 'Faint mark left behind or outline copy' },
  { word: 'LUNCH', clue: 'Midday meal between breakfast and dinner' },
  { word: 'ATLAS', clue: 'Bound collection of geographical maps' },
  { word: 'BADGE', clue: 'Small emblem worn to show achievement' },
  { word: 'CEDAR', clue: 'Fragrant evergreen timber tree' },
  { word: 'COMET', clue: 'Icy solar-system traveler with a bright tail' },
  { word: 'DELTA', clue: 'Triangular river mouth or Greek letter' },
  { word: 'EAGLE', clue: 'Keen-eyed soaring bird of prey' },
  { word: 'FLASK', clue: 'Narrow-necked laboratory or travel bottle' },
  { word: 'GLOBE', clue: 'Spherical scale model of planet Earth' },
  { word: 'HONEY', clue: 'Sweet golden nectar crafted by bees' },
  { word: 'IVORY', clue: 'Warm creamy-white classic shade' },
  { word: 'JEWEL', clue: 'Cut and polished precious gemstone' },
  { word: 'KAYAK', clue: 'Narrow double-bladed paddle boat' },
  { word: 'LASER', clue: 'Focused coherent beam of light' },
  { word: 'MEDAL', clue: 'Stamped metal prize for winners' },
  { word: 'NOBLE', clue: 'Showing high moral character or rank' },
  { word: 'OLIVE', clue: 'Mediterranean grove fruit and oil source' },
  { word: 'PIANO', clue: '88-key percussion keyboard instrument' },
  { word: 'QUILT', clue: 'Stitched multi-layer warm bedcover' },
  { word: 'RADAR', clue: 'Radio wave object detection system' },
  { word: 'SOLAR', clue: 'Powered by energy from the sun' },
  { word: 'TEMPO', clue: 'Speed or pace of a musical piece' },
  { word: 'ULTRA', clue: 'Going far beyond ordinary limits' },
  { word: 'VAULT', clue: 'Arched ceiling or secure treasure room' },
  { word: 'WHALE', clue: 'Largest ocean-dwelling mammal' },
  { word: 'YACHT', clue: 'Sleek sailboat built for cruising or racing' },
  { word: 'ZEBRA', clue: 'African equine striped in black and white' },
];

export function getWordleTargetForLevel(rawLevel: number): WordleTarget {
  const level = Math.max(1, Math.floor(rawLevel));
  // Deterministic cycle-based stride so every level 1..∞ maps cleanly without short repeats
  const n = WORDLE_TARGETS.length;
  const cycle = Math.floor((level - 1) / n);
  const offset = (level - 1) % n;
  const stride = ((cycle * 7 + 1) % n) || 1;
  const idx = (offset * stride + cycle * 11) % n;
  return WORDLE_TARGETS[idx];
}

const EXTRA_VALID_GUESSES = [
  'ABOUT', 'ABOVE', 'ACTOR', 'ACUTE', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER', 'AGAIN', 'AGENT',
  'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIEN', 'ALIGN', 'ALIVE', 'ALLOW', 'ALONE',
  'ALONG', 'ALTER', 'AMBER', 'AMONG', 'ANGLE', 'ANGRY', 'APART', 'APPLE', 'APPLY', 'ARENA',
  'ARGUE', 'ARISE', 'ARMOR', 'ARRAY', 'ARROW', 'ASIDE', 'ASSET', 'ATLAS', 'AUDIO', 'AUDIT',
  'AVOID', 'AWARD', 'AWARE', 'BADGE', 'BAKER', 'BASIS', 'BEACH', 'BEAST', 'BEGIN', 'BEING',
  'BELOW', 'BENCH', 'BERRY', 'BIRTH', 'BLACK', 'BLADE', 'BLAME', 'BLANK', 'BLAST', 'BLEND',
  'BLESS', 'BLIND', 'BLOCK', 'BLOOM', 'BOARD', 'BOOST', 'BOOTH', 'BOUND', 'BRAIN', 'BRAND',
  'BREAD', 'BREAK', 'BREED', 'BRICK', 'BRIDE', 'BRIEF', 'BRING', 'BROAD', 'BROKE', 'BROWN',
  'BRUSH', 'BUILD', 'BUILT', 'BUYER', 'CABIN', 'CABLE', 'CAMEL', 'CANAL', 'CANDY', 'CANOE',
  'CARGO', 'CARRY', 'CARVE', 'CATCH', 'CAUSE', 'CEDAR', 'CHAIN', 'CHAIR', 'CHALK', 'CHASE',
  'CHEAP', 'CHECK', 'CHEEK', 'CHEER', 'CHEST', 'CHIEF', 'CHILD', 'CHILL', 'CHINA', 'CHOIR',
  'CHORD', 'CHOSE', 'CIVIL', 'CLAIM', 'CLASH', 'CLASS', 'CLEAN', 'CLEAR', 'CLERK', 'CLICK',
  'CLIFF', 'CLIMB', 'CLOCK', 'CLONE', 'CLOSE', 'CLOTH', 'COACH', 'COAST', 'COLOR', 'COMET',
  'COMIC', 'COUNT', 'COURT', 'COVER', 'CRACK', 'CRAFT', 'CRASH', 'CRATE', 'CRAVE', 'CRAWL',
  'CREAM', 'CREED', 'CREEK', 'CREEP', 'CREST', 'CRIME', 'CRISP', 'CROSS', 'CROWD', 'CRUEL',
  'CRUSH', 'CRUST', 'CURVE', 'CYCLE', 'DAILY', 'DAIRY', 'DANCE', 'DEALT', 'DEATH', 'DEBUT',
  'DELAY', 'DELTA', 'DENSE', 'DEPTH', 'DERBY', 'DIARY', 'DIGIT', 'DINER', 'DOUBT', 'DOUGH',
  'DRAFT', 'DRAIN', 'DRAMA', 'DRANK', 'DRAWN', 'DREAM', 'DRESS', 'DRIFT', 'DRILL', 'DRINK',
  'DRIVE', 'DRONE', 'DROVE', 'EAGER', 'EAGLE', 'EARLY', 'EARTH', 'EIGHT', 'ELDER', 'ELITE',
  'EMPTY', 'ENEMY', 'ENJOY', 'ENTER', 'ENTRY', 'EQUAL', 'ERROR', 'EVENT', 'EVERY', 'EXACT',
  'EXIST', 'EXTRA', 'FAITH', 'FALSE', 'FANCY', 'FAULT', 'FAVOR', 'FEAST', 'FENCE', 'FERRY',
  'FEVER', 'FIBER', 'FIELD', 'FIFTH', 'FIFTY', 'FIGHT', 'FINAL', 'FIRST', 'FIXED', 'FLASH',
  'FLASK', 'FLEET', 'FLESH', 'FLIGHT', 'FLOAT', 'FLOCK', 'FLOOD', 'FLOOR', 'FLOUR', 'FLUID',
  'FLUSH', 'FLUTE', 'FOCUS', 'FORCE', 'FORGE', 'FORTH', 'FORTY', 'FORUM', 'FOUND', 'FRAME',
  'FRANK', 'FRAUD', 'FRESH', 'FRONT', 'FRUIT', 'FULLY', 'FUNNY', 'GIANT', 'GIVEN', 'GLASS',
  'GLOBE', 'GLORY', 'GLOVE', 'GRACE', 'GRADE', 'GRAIN', 'GRAND', 'GRANT', 'GRAPE', 'GRAPH',
  'GRASP', 'GRASS', 'GRAVE', 'GREAT', 'GREEN', 'GREET', 'GRIEF', 'GRILL', 'GRIND', 'GROSS',
  'GROUP', 'GROVE', 'GROWN', 'GUARD', 'GUESS', 'GUEST', 'GUIDE', 'GUILD', 'HABIT', 'HAPPY',
  'HARDY', 'HARSH', 'HASTE', 'HEART', 'HEAVY', 'HEDGE', 'HELLO', 'HENCE', 'HERON', 'HOBBY',
  'HONEY', 'HONOR', 'HORSE', 'HOTEL', 'HOUND', 'HOUSE', 'HUMAN', 'HUMOR', 'IDEAL', 'IMAGE',
  'INDEX', 'INNER', 'INPUT', 'IRONY', 'ISSUE', 'IVORY', 'JELLY', 'JEWEL', 'JOINT', 'JOKER',
  'JUDGE', 'JUICE', 'JUMBO', 'KAYAK', 'KNIFE', 'KNOCK', 'KNOWN', 'LABEL', 'LABOR', 'LARGE',
  'LASER', 'LATER', 'LAUGH', 'LAYER', 'LEARN', 'LEASE', 'LEAST', 'LEAVE', 'LEGAL', 'LEMON',
  'LEVEL', 'LIGHT', 'LIMIT', 'LINEN', 'LIVER', 'LOCAL', 'LODGE', 'LOGIC', 'LOOSE', 'LOVER',
  'LOWER', 'LOYAL', 'LUCKY', 'LUNAR', 'LYRIC', 'MAGIC', 'MAJOR', 'MAKER', 'MANOR', 'MARCH',
  'MATCH', 'MAYOR', 'MEANT', 'MEDAL', 'MEDIA', 'MELON', 'MERCY', 'MERGE', 'MERIT', 'MERRY',
  'METAL', 'METER', 'MICRO', 'MIDST', 'MIGHT', 'MINOR', 'MINUS', 'MIXED', 'MODEL', 'MODEM',
  'MOIST', 'MONEY', 'MONTH', 'MORAL', 'MOTOR', 'MOUNT', 'MOUSE', 'MOUTH', 'MOVIE', 'MUDDY',
  'MUSIC', 'NAIVE', 'NAVAL', 'NERVE', 'NEVER', 'NEWLY', 'NIGHT', 'NINTH', 'NOBLE', 'NOISE',
  'NORTH', 'NOTCH', 'NOTES', 'NOVEL', 'NURSE', 'NYLON', 'OCCUR', 'OFFER', 'OFTEN', 'OLIVE',
  'ONION', 'OPERA', 'OTHER', 'OUGHT', 'OUNCE', 'OUTER', 'OWNER', 'OXIDE', 'OZONE', 'PAINT',
  'PANEL', 'PANIC', 'PAPER', 'PARTY', 'PASTA', 'PATCH', 'PAUSE', 'PEACE', 'PEACH', 'PEDAL',
  'PENNY', 'PERCH', 'PHASE', 'PHONE', 'PHOTO', 'PIANO', 'PIECE', 'PILOT', 'PINCH', 'PITCH',
  'PIZZA', 'PLACE', 'PLAIN', 'PLANE', 'PLANK', 'PLATE', 'PLAZA', 'PLEAD', 'PLUCK', 'PLUMB',
  'PLUME', 'POINT', 'POISE', 'POLAR', 'POUND', 'POWER', 'PRESS', 'PRICE', 'PRIDE', 'PRIME',
  'PRINT', 'PRIOR', 'PRIZE', 'PROBE', 'PROOF', 'PROUD', 'PROVE', 'PULSE', 'PUNCH', 'PUPIL',
  'PURSE', 'QUEEN', 'QUERY', 'QUEUE', 'QUICK', 'QUIET', 'QUILT', 'QUITE', 'QUOTA', 'QUOTE',
  'RADAR', 'RADIO', 'RAISE', 'RALLY', 'RANCH', 'RANGE', 'RAPID', 'RATIO', 'REACH', 'REACT',
  'READY', 'REALM', 'REBEL', 'REFER', 'REIGN', 'RELAX', 'RELAY', 'RELIC', 'REPLY', 'RIDER',
  'RIDGE', 'RIFLE', 'RIGHT', 'RIGID', 'RINSE', 'RISEN', 'RIVAL', 'ROAST', 'ROBIN', 'ROBOT',
  'ROCKY', 'RODEO', 'ROGUE', 'ROMAN', 'ROOST', 'ROUGH', 'ROUND', 'ROUTE', 'ROYAL', 'RUGBY',
  'RULER', 'RURAL', 'RUSTY', 'SAINT', 'SALAD', 'SALON', 'SALSA', 'SANDY', 'SAUCE', 'SCALE',
  'SCARE', 'SCARF', 'SCARY', 'SCENE', 'SCENT', 'SCOPE', 'SCORE', 'SCOUT', 'SCRAP', 'SCREW',
  'SEIZE', 'SENSE', 'SERVE', 'SEVEN', 'SHADE', 'SHAFT', 'SHAKE', 'SHALL', 'SHAME', 'SHAPE',
  'SHARE', 'SHARK', 'SHARP', 'SHAVE', 'SHEEP', 'SHEER', 'SHEET', 'SHELF', 'SHELL', 'SHIFT',
  'SHINE', 'SHIRT', 'SHOCK', 'SHOOT', 'SHORE', 'SHORT', 'SHOUT', 'SHOVE', 'SHOWN', 'SHRUB',
  'SIGHT', 'SIGMA', 'SILLY', 'SINCE', 'SIXTH', 'SIXTY', 'SIZED', 'SKILL', 'SKIRT', 'SKULL',
  'SLASH', 'SLEEP', 'SLICE', 'SLIDE', 'SLOPE', 'SMALL', 'SMASH', 'SMELL', 'SMILE', 'SMOKE',
  'SNACK', 'SNAKE', 'SOLAR', 'SOLID', 'SOLVE', 'SONIC', 'SORRY', 'SOUND', 'SOUTH', 'SPACE',
  'SPADE', 'SPARE', 'SPEAK', 'SPEED', 'SPELL', 'SPEND', 'SPENT', 'SPICE', 'SPIKE', 'SPILL',
  'SPINE', 'SPITE', 'SPLIT', 'SPOKE', 'SPORT', 'SPRAY', 'SQUAD', 'STACK', 'STAFF', 'STAGE',
  'STAIN', 'STAIR', 'STAKE', 'STALE', 'STALK', 'STALL', 'STAMP', 'STAND', 'STARE', 'STARK',
  'START', 'STATE', 'STAYS', 'STEAD', 'STEAK', 'STEAL', 'STEEL', 'STEEP', 'STEER', 'STERN',
  'STICK', 'STIFF', 'STILL', 'STING', 'STOCK', 'STOIC', 'STOKE', 'STOLE', 'STOMP', 'STOOD',
  'STOOL', 'STORE', 'STORM', 'STORY', 'STOUT', 'STOVE', 'STRAP', 'STRAW', 'STRAY', 'STRIP',
  'STRUM', 'STUDY', 'STUFF', 'STUMP', 'STYLE', 'SUGAR', 'SUITE', 'SUNNY', 'SUPER', 'SURGE',
  'SWAMP', 'SWARM', 'SWEAR', 'SWEAT', 'SWEEP', 'SWEET', 'SWELL', 'SWEPT', 'SWING', 'SWIRL',
  'SWORD', 'SWORE', 'SYRUP', 'TABLE', 'TASTE', 'TEACH', 'TEMPO', 'TENSE', 'TENTH', 'THEFT',
  'THEIR', 'THEME', 'THERE', 'THESE', 'THICK', 'THIEF', 'THIGH', 'THING', 'THINK', 'THIRD',
  'THORN', 'THOSE', 'THREE', 'THREW', 'THROW', 'THUMB', 'TIGHT', 'TIMER', 'TIRED', 'TITLE',
  'TOAST', 'TODAY', 'TOKEN', 'TONIC', 'TOPIC', 'TORCH', 'TOTAL', 'TOUCH', 'TOUGH', 'TOWEL',
  'TOWER', 'TOXIC', 'TRADE', 'TRAIL', 'TRAIN', 'TRAIT', 'TRASH', 'TREAT', 'TREND', 'TRIAL',
  'TRIBE', 'TRICK', 'TRIED', 'TROOP', 'TROUT', 'TRUCK', 'TRULY', 'TRUMP', 'TRUNK', 'TRUST',
  'TRUTH', 'TULIP', 'TUNER', 'TURBO', 'TUTOR', 'TWICE', 'TWINS', 'TWIST', 'ULTRA', 'UNCLE',
  'UNDER', 'UNDUE', 'UNFIT', 'UNION', 'UNITE', 'UNITY', 'UNTIL', 'UPPER', 'UPSET', 'URBAN',
  'USAGE', 'USUAL', 'UTTER', 'VAGUE', 'VALID', 'VALUE', 'VALVE', 'VAPOR', 'VAULT', 'VENUE',
  'VERSE', 'VIDEO', 'VIGOR', 'VILLA', 'VINYL', 'VIOLA', 'VIPER', 'VIRAL', 'VIRUS', 'VISIT',
  'VISOR', 'VISTA', 'VITAL', 'VIVID', 'VOCAL', 'VODKA', 'VOICE', 'VOTER', 'WAGON', 'WAIST',
  'WASTE', 'WATCH', 'WATER', 'WEARY', 'WEAVE', 'WEDGE', 'WEIGH', 'WEIRD', 'WHALE', 'WHEAT',
  'WHEEL', 'WHERE', 'WHICH', 'WHILE', 'WHIRL', 'WHITE', 'WHOLE', 'WHOSE', 'WIDEN', 'WIDER',
  'WIDTH', 'WITCH', 'WOMAN', 'WOMEN', 'WORLD', 'WORRY', 'WORSE', 'WORST', 'WORTH', 'WOULD',
  'WOUND', 'WOVEN', 'WRATH', 'WRECK', 'WRIST', 'WRITE', 'WRONG', 'WROTE', 'YACHT', 'YEARN',
  'YEAST', 'YIELD', 'YOUNG', 'YOUTH', 'ZEBRA', 'ZESTY', 'ZONED',
];

export const VALID_WORDLE_WORDS: Set<string> = new Set([
  ...WORDLE_TARGETS.map((t) => t.word),
  ...EXTRA_VALID_GUESSES,
]);

export function isValidWordleGuess(word: string): boolean {
  const clean = word.trim().toUpperCase();
  return clean.length === 5 && /^[A-Z]{5}$/.test(clean) && VALID_WORDLE_WORDS.has(clean);
}

/**
 * Evaluates a 5-letter guess against a 5-letter target using standard duplicate-safe Wordle rules:
 * Pass 1 marks exact position matches ('correct') and decrements remaining target letter counts.
 * Pass 2 marks misplaced letters ('present') only up to the remaining count in the target.
 */
export function evaluateWordleGuess(guess: string, target: string): LetterState[] {
  const g = guess.toUpperCase().split('');
  const t = target.toUpperCase().split('');
  const result: LetterState[] = new Array(5).fill('absent');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    if (g[i] === t[i]) {
      result[i] = 'correct';
    } else {
      remainingCounts[t[i]] = (remainingCounts[t[i]] || 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    if (remainingCounts[ch] && remainingCounts[ch] > 0) {
      result[i] = 'present';
      remainingCounts[ch] -= 1;
    }
  }

  return result;
}

const STATE_PRIORITY: Record<LetterState, number> = {
  empty: 0,
  absent: 1,
  present: 2,
  correct: 3,
};

export function mergeKeyboardStates(
  guesses: { word: string; states: LetterState[] }[]
): Record<string, LetterState> {
  const map: Record<string, LetterState> = {};
  for (const row of guesses) {
    for (let i = 0; i < row.word.length; i++) {
      const letter = row.word[i].toUpperCase();
      const nextState = row.states[i];
      const prevState = map[letter] ?? 'empty';
      if (STATE_PRIORITY[nextState] > STATE_PRIORITY[prevState]) {
        map[letter] = nextState;
      }
    }
  }
  return map;
}
