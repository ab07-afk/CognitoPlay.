export interface SpellBeePuzzle {
  id: string;
  title: string;
  center: string;
  outer: string[];
  words: string[];
}

export const SPELL_BEE_PUZZLES: SpellBeePuzzle[] = [
  {
    id: 'garden',
    title: 'Botanical Bloom',
    center: 'A',
    outer: ['G', 'R', 'D', 'E', 'N', 'S'],
    words: [
      'AGED', 'AGES', 'ANGER', 'ANGERS', 'AREA', 'AREAS', 'DARE', 'DARES', 'DARN', 'DARNS',
      'DEAN', 'DEANS', 'DEAR', 'DEARS', 'EARN', 'EARNS', 'EARS', 'EASE', 'EASED', 'EDEN',
      'ERAS', 'ERASE', 'ERASED', 'GARDEN', 'GARDENS', 'GEAR', 'GEARS', 'GRAD', 'GRADE',
      'GRADES', 'GRAND', 'GRANDE', 'NEAR', 'NEARS', 'RAGE', 'RAGED', 'RAGES', 'RANG',
      'RANGE', 'RANGED', 'RANGES', 'READ', 'READS', 'REAR', 'REARS', 'SAGE', 'SAND',
      'SANE', 'SANG', 'SEAR', 'SEARING', 'SNAG', 'SNARE', 'SNARED',
    ].filter((w) => /^[GARDENS]+$/.test(w) && w.includes('A') && w.length >= 4),
  },
  {
    id: 'planet',
    title: 'Cosmic Orbit',
    center: 'T',
    outer: ['P', 'L', 'A', 'N', 'E', 'S'],
    words: [
      'ANTE', 'ANTES', 'EATS', 'ETNA', 'LAST', 'LATE', 'LEAN', 'LEANT', 'LEAPT', 'LEAST',
      'LENT', 'LEST', 'NEAT', 'NEST', 'NETS', 'PALE', 'PALEST', 'PANT', 'PANTS', 'PAST',
      'PASTE', 'PATE', 'PATES', 'PEAT', 'PELT', 'PELTS', 'PENT', 'PEST', 'PETS', 'PLAN',
      'PLANE', 'PLANES', 'PLANET', 'PLANETS', 'PLANT', 'PLANTS', 'PLAT', 'PLATE', 'PLATES',
      'PLEAT', 'PLEATS', 'SALT', 'SATE', 'SEAL', 'SEAT', 'SENT', 'SEPT', 'SLANT', 'SLAT',
      'SLATE', 'SLEPT', 'SPAT', 'SPATE', 'SPELT', 'SPENT', 'SPLAT', 'STALE', 'STAPLE',
      'STATE', 'STEAL', 'STEP', 'TALE', 'TALES', 'TAPE', 'TAPES', 'TAPS', 'TEAL', 'TEALS',
      'TEAM', 'TEAS', 'TEASE', 'TENS', 'TENSE', 'TENT', 'TENTS', 'TEST',
    ].filter((w) => /^[PLANETS]+$/.test(w) && w.includes('T') && w.length >= 4),
  },
  {
    id: 'master',
    title: 'Workshop Craft',
    center: 'R',
    outer: ['M', 'A', 'S', 'T', 'E', 'C'],
    words: [
      'ACRE', 'ACRES', 'AREA', 'ARES', 'ARMS', 'ARTS', 'CARE', 'CARES', 'CARS', 'CART',
      'CARTS', 'CASTER', 'CRAM', 'CRAMS', 'CRATE', 'CRATES', 'CREAM', 'CREAMS', 'CREST',
      'EARS', 'EAST', 'ERAS', 'ERASE', 'MARE', 'MARES', 'MARS', 'MART', 'MARTS', 'MASTER',
      'MASTERS', 'MATER', 'MATTER', 'RACE', 'RACES', 'RAMS', 'RATE', 'RATES', 'REAM',
      'REAMS', 'REAR', 'REARS', 'REST', 'SCAM', 'SCAR', 'SCARE', 'SCARES', 'SCRAM',
      'SEAR', 'SMART', 'SMARTER', 'STAR', 'STARE', 'STARES', 'STARS', 'START', 'STREAM',
      'STREAMS', 'TAME', 'TAMER', 'TARES', 'TARS', 'TEAM', 'TEAR', 'TEARS', 'TERM',
      'TERMS', 'TRAM', 'TRAMS', 'TREE', 'TREES',
    ].filter((w) => /^[MASTERC]+$/.test(w) && w.includes('R') && w.length >= 4),
  },
  {
    id: 'bright',
    title: 'Morning Light',
    center: 'I',
    outer: ['B', 'R', 'G', 'H', 'T', 'N'],
    words: [
      'BIRTH', 'BRIG', 'BRIGHT', 'BRING', 'BRIT', 'GIRT', 'GIRTH', 'GRIN', 'GRIT',
      'HIGH', 'HINT', 'INNING', 'NIGH', 'NIGHT', 'RIGHT', 'RING', 'THIN', 'THING',
      'TIGHT', 'TINY', 'TRIG', 'GRINNING', 'HITTING', 'BITING', 'BRINING', 'RINGING',
    ].filter((w) => /^[BRGHTNI]+$/.test(w) && w.includes('I') && w.length >= 4),
  },
  {
    id: 'painter',
    title: 'Studio Palette',
    center: 'P',
    outer: ['A', 'I', 'N', 'T', 'E', 'R'],
    words: [
      'APART', 'APER', 'APERT', 'APTLY', 'EARP', 'NAPE', 'NEAR', 'NEAT', 'PAIN', 'PAINS',
      'PAINT', 'PAINTER', 'PAIR', 'PANE', 'PANT', 'PARE', 'PART', 'PATE', 'PATEN', 'PEAR',
      'PEAT', 'PEER', 'PENT', 'PERT', 'PIER', 'PINE', 'PINT', 'PIPE', 'PIPER', 'PITA',
      'PRAT', 'PRATE', 'PREP', 'RAPE', 'RAPT', 'REAP', 'RIPE', 'RIPEN', 'TAPE', 'TAPER',
      'TAPIR', 'TEAP', 'TRAP', 'TRIP', 'TRIPE',
    ].filter((w) => /^[PAINTER]+$/.test(w) && w.includes('P') && w.length >= 4),
  },
  {
    id: 'dolphin',
    title: 'Ocean Deep',
    center: 'O',
    outer: ['D', 'L', 'P', 'H', 'I', 'N'],
    words: [
      'DIOL', 'DOLL', 'DOLPHIN', 'HOLD', 'HOOD', 'HOOP', 'IDOL', 'LION', 'LOIN', 'LOON',
      'LOOP', 'NOON', 'ODIN', 'OLIO', 'ONION', 'PHONO', 'PLOD', 'POND', 'POOL', 'POOH',
    ].filter((w) => /^[DOLPHIN]+$/.test(w) && w.includes('O') && w.length >= 4),
  },
  {
    id: 'crystal',
    title: 'Mineral Prism',
    center: 'L',
    outer: ['C', 'R', 'Y', 'S', 'T', 'A'],
    words: [
      'ALLY', 'ALTAR', 'CALL', 'CARL', 'CLAY', 'CRYSTAL', 'LACY', 'LAST', 'LAYS', 'RALLY',
      'SALT', 'SALTY', 'SCAL', 'SCALY', 'SLAT', 'SLAY', 'STALL', 'TALL', 'TALLY', 'TRIAL',
      'YALL',
    ].filter((w) => /^[CRYSTAL]+$/.test(w) && w.includes('L') && w.length >= 4),
  },
  {
    id: 'compass',
    title: 'Wayfinder',
    center: 'C',
    outer: ['O', 'M', 'P', 'A', 'S', 'N'],
    words: [
      'CAMP', 'CAMPS', 'CAMS', 'CANS', 'CAPO', 'CAPON', 'CAPS', 'COAX', 'COMA', 'COMAS',
      'COMP', 'COMPASS', 'COOP', 'COOPS', 'COPA', 'COPS', 'MACS', 'MOCO', 'PACA', 'SCAN',
      'SCAM', 'SCAMP', 'SCAMPS', 'SCOOP',
    ].filter((w) => /^[COMPASN]+$/.test(w) && w.includes('C') && w.length >= 4),
  },
];

// Curated word pool used to dynamically build endless valid hives for Level 9..∞
const EXTRA_HIVE_WORDS = [
  'ABLE', 'ACID', 'ACORN', 'ACRE', 'ACTED', 'ACTOR', 'AGED', 'AGES', 'AIDE', 'AIMS',
  'AIRS', 'AIRY', 'ALERT', 'ALIEN', 'ALIGN', 'ALIVE', 'ALLEY', 'ALLOW', 'ALONE', 'ALONG',
  'ALTER', 'AMBER', 'AMEND', 'AMPLE', 'ANGEL', 'ANGER', 'ANGLE', 'ANGRY', 'ANKLE', 'ANTS',
  'APART', 'APPLE', 'APRIL', 'APRON', 'ARCH', 'AREA', 'ARENA', 'ARISE', 'ARMED', 'ARMOR',
  'ARMY', 'ARTS', 'ASHEN', 'ASIDE', 'ATLAS', 'ATOM', 'ATTIC', 'AUDIO', 'AUDIT', 'AUNT',
  'AUTO', 'AVID', 'AVOID', 'AWAIT', 'AWAKE', 'AWARD', 'AWARE', 'AXIS', 'BACK', 'BADGE',
  'BAIL', 'BAKE', 'BAKER', 'BALD', 'BALE', 'BALL', 'BAND', 'BANE', 'BANG', 'BANK',
  'BARE', 'BARK', 'BARN', 'BASE', 'BASH', 'BASIC', 'BASIL', 'BASIN', 'BASIS', 'BASK',
  'BASS', 'BATH', 'BEACH', 'BEAD', 'BEAK', 'BEAM', 'BEAN', 'BEAR', 'BEARD', 'BEAST',
  'BEAT', 'BECK', 'BEEF', 'BEEN', 'BEER', 'BEET', 'BEGIN', 'BEING', 'BELL', 'BELOW',
  'BELT', 'BENCH', 'BEND', 'BENT', 'BERRY', 'BEST', 'BETA', 'BIAS', 'BIKE', 'BILE',
  'BILL', 'BIND', 'BIRD', 'BIRTH', 'BITE', 'BLACK', 'BLADE', 'BLAME', 'BLAND', 'BLANK',
  'BLAST', 'BLAZE', 'BLEAK', 'BLEND', 'BLESS', 'BLIND', 'BLINK', 'BLISS', 'BLOCK', 'BLOOD',
  'BLOOM', 'BLOWN', 'BLUE', 'BLUFF', 'BLUNT', 'BLUR', 'BOAR', 'BOARD', 'BOAST', 'BOAT',
  'BODY', 'BOIL', 'BOLD', 'BOLT', 'BOND', 'BONE', 'BOOK', 'BOOM', 'BOOST', 'BOOT',
  'BOOTH', 'BORE', 'BORN', 'BOSS', 'BOTH', 'BOUND', 'BOWL', 'BOXED', 'BRACE', 'BRAIN',
  'BRAKE', 'BRAND', 'BRASS', 'BRAVE', 'BREAD', 'BREAK', 'BREED', 'BRICK', 'BRIDE', 'BRIEF',
  'BRIM', 'BRING', 'BRINK', 'BRISK', 'BROAD', 'BROIL', 'BROKE', 'BROOK', 'BROOM', 'BROWN',
  'BRUSH', 'BUCK', 'BUDDY', 'BUILD', 'BUILT', 'BULB', 'BULK', 'BULL', 'BUMP', 'BUNCH',
  'BUNK', 'BURN', 'BURST', 'BUSH', 'BUSY', 'BUYER', 'BUZZ', 'CABIN', 'CABLE', 'CACHE',
  'CAGE', 'CAKE', 'CALF', 'CALL', 'CALM', 'CAME', 'CAMEL', 'CAMP', 'CANAL', 'CANDY',
  'CANE', 'CANOE', 'CAPE', 'CARD', 'CARE', 'CARGO', 'CARP', 'CARRY', 'CART', 'CARVE',
  'CASE', 'CASH', 'CAST', 'CATCH', 'CAUSE', 'CAVE', 'CEASE', 'CEDAR', 'CELL', 'CENT',
  'CHAIN', 'CHAIR', 'CHALK', 'CHAMP', 'CHANT', 'CHAOS', 'CHARM', 'CHART', 'CHASE', 'CHAT',
  'CHEAP', 'CHEAT', 'CHECK', 'CHEEK', 'CHEER', 'CHESS', 'CHEST', 'CHIEF', 'CHILD', 'CHILL',
  'CHIME', 'CHIN', 'CHIP', 'CHOIR', 'CHOKE', 'CHORD', 'CHORE', 'CHOSE', 'CHUCK', 'CHURN',
  'CIDER', 'CIGAR', 'CINCH', 'CIRCA', 'CITED', 'CITY', 'CIVIC', 'CIVIL', 'CLAIM', 'CLAMP',
  'CLAN', 'CLAP', 'CLASH', 'CLASP', 'CLASS', 'CLAW', 'CLAY', 'CLEAN', 'CLEAR', 'CLEAT',
  'CLERK', 'CLICK', 'CLIFF', 'CLIMB', 'CLING', 'CLIP', 'CLOAK', 'CLOCK', 'CLONE', 'CLOSE',
  'CLOTH', 'CLOUD', 'CLOUT', 'CLOVE', 'CLOWN', 'CLUB', 'CLUCK', 'CLUE', 'CLUMP', 'CLUNG',
  'COACH', 'COAL', 'COAST', 'COAT', 'COAX', 'CODE', 'COIL', 'COIN', 'COLD', 'COLOR',
  'COLT', 'COMB', 'COME', 'COMET', 'COMIC', 'CONE', 'COOK', 'COOL', 'COPE', 'COPY',
  'CORAL', 'CORD', 'CORE', 'CORK', 'CORN', 'COST', 'COUCH', 'COUGH', 'COULD', 'COUNT',
  'COURT', 'COVE', 'COVER', 'COZY', 'CRAB', 'CRACK', 'CRAFT', 'CRAG', 'CRAM', 'CRAMP',
  'CRANE', 'CRANK', 'CRASH', 'CRATE', 'CRAVE', 'CRAWL', 'CRAZE', 'CRAZY', 'CREAK', 'CREAM',
  'CREED', 'CREEK', 'CREEP', 'CREST', 'CREW', 'CRIB', 'CRIME', 'CRISP', 'CROAK', 'CROP',
  'CROSS', 'CROW', 'CROWD', 'CROWN', 'CRUDE', 'CRUEL', 'CRUMB', 'CRUSH', 'CRUST', 'CUBE',
  'CUFF', 'CULT', 'CURB', 'CURE', 'CURL', 'CURRY', 'CURSE', 'CURVE', 'CYCLE', 'DAILY',
  'DAIRY', 'DAISY', 'DAME', 'DAMP', 'DANCE', 'DARE', 'DARK', 'DARN', 'DART', 'DASH',
  'DATA', 'DATE', 'DAWN', 'DAYS', 'DEAL', 'DEALT', 'DEAN', 'DEAR', 'DEATH', 'DEBIT',
  'DEBUT', 'DECK', 'DEED', 'DEEM', 'DEEP', 'DEER', 'DELAY', 'DELTA', 'DELVE', 'DENSE',
  'DENT', 'DENY', 'DEPTH', 'DERBY', 'DESK', 'DIAL', 'DIARY', 'DICE', 'DIET', 'DIGIT',
  'DIME', 'DINE', 'DINER', 'DING', 'DINT', 'DIRE', 'DIRT', 'DISC', 'DISH', 'DISK',
  'DIVE', 'DOCK', 'DOES', 'DOLE', 'DOLL', 'DOME', 'DONE', 'DOOM', 'DOOR', 'DOPE',
  'DOSE', 'DOTE', 'DOUBT', 'DOUGH', 'DOVE', 'DOWN', 'DOZE', 'DRAFT', 'DRAG', 'DRAIN',
  'DRAKE', 'DRAMA', 'DRANK', 'DRAPE', 'DRAW', 'DRAWN', 'DREAD', 'DREAM', 'DRESS', 'DREW',
  'DRIED', 'DRIFT', 'DRILL', 'DRINK', 'DRIP', 'DRIVE', 'DRONE', 'DROOL', 'DROOP', 'DROP',
  'DROVE', 'DROWN', 'DRUG', 'DRUM', 'DUAL', 'DUCK', 'DUCT', 'DUEL', 'DUET', 'DUKE',
  'DULL', 'DULY', 'DUMB', 'DUMP', 'DUNE', 'DUNK', 'DUSK', 'DUST', 'DUTY', 'EACH',
  'EAGER', 'EAGLE', 'EARL', 'EARN', 'EARS', 'EARTH', 'EASE', 'EAST', 'EASY', 'EATS',
  'ECHO', 'EDGE', 'EDIT', 'EIGHT', 'ELDER', 'ELECT', 'ELITE', 'ELM', 'ELSE', 'EMBER',
  'EMIT', 'EMPTY', 'ENDED', 'ENEMY', 'ENJOY', 'ENTER', 'ENTRY', 'ENVOY', 'EPIC', 'EQUAL',
  'EQUIP', 'ERASE', 'ERECT', 'ERROR', 'ERUPT', 'ESSAY', 'ETHER', 'ETHIC', 'EVADE', 'EVEN',
  'EVENT', 'EVERY', 'EVICT', 'EXACT', 'EXALT', 'EXAM', 'EXCEL', 'EXERT', 'EXILE', 'EXIST',
  'EXIT', 'EXTRA', 'FABLE', 'FACE', 'FACT', 'FADE', 'FAIL', 'FAINT', 'FAIR', 'FAITH',
  'FAKE', 'FALL', 'FALSE', 'FAME', 'FANCY', 'FANG', 'FARE', 'FARM', 'FAST', 'FATE',
  'FAULT', 'FAUNA', 'FAVOR', 'FEAR', 'FEAST', 'FEAT', 'FEED', 'FEEL', 'FEET', 'FELL',
  'FELT', 'FENCE', 'FERN', 'FERRY', 'FETCH', 'FEUD', 'FEVER', 'FEWER', 'FIBER', 'FIELD',
  'FIEND', 'FIERY', 'FIFTH', 'FIFTY', 'FIGHT', 'FILE', 'FILL', 'FILM', 'FILTH', 'FINAL',
  'FINCH', 'FIND', 'FINE', 'FIRE', 'FIRM', 'FIRST', 'FISH', 'FIST', 'FIVE', 'FIXED',
  'FIZZ', 'FLAG', 'FLAIR', 'FLAKE', 'FLAME', 'FLANK', 'FLAP', 'FLARE', 'FLASH', 'FLASK',
  'FLAT', 'FLAW', 'FLAX', 'FLEA', 'FLED', 'FLEE', 'FLEET', 'FLESH', 'FLEW', 'FLEX',
  'FLICK', 'FLIER', 'FLING', 'FLINT', 'FLIP', 'FLIRT', 'FLOAT', 'FLOCK', 'FLOOD', 'FLOOR',
  'FLOUR', 'FLOW', 'FLOWN', 'FLUID', 'FLUKE', 'FLUNG', 'FLUSH', 'FLUTE', 'FOAM', 'FOCAL',
  'FOCUS', 'FOGGY', 'FOIL', 'FOLD', 'FOLK', 'FOND', 'FONT', 'FOOD', 'FOOL', 'FOOT',
  'FORAY', 'FORCE', 'FORD', 'FORE', 'FORGE', 'FORK', 'FORM', 'FORT', 'FORTH', 'FORTY',
  'FORUM', 'FOUL', 'FOUND', 'FOUNT', 'FOUR', 'FOWL', 'FRAME', 'FRANK', 'FRAUD', 'FRAY',
  'FREE', 'FRESH', 'FRET', 'FRIED', 'FRIEND', 'FRILL', 'FRISK', 'FROG', 'FROM', 'FRONT',
  'FROST', 'FROWN', 'FROZE', 'FRUIT', 'FUEL', 'FULL', 'FUME', 'FUND', 'FUNGI', 'FUNK',
  'FUNNY', 'FURRY', 'FURY', 'FUSE', 'FUSS', 'FUZZ', 'GAIN', 'GAIT', 'GALA', 'GALE',
  'GALL', 'GAME', 'GANG', 'GAPE', 'GARB', 'GARDEN', 'GASH', 'GASP', 'GATE', 'GAUGE',
  'GAUNT', 'GAUZE', 'GAVE', 'GAWK', 'GAZE', 'GEAR', 'GEEK', 'GEMS', 'GENE', 'GENIE',
  'GENRE', 'GENT', 'GERM', 'GHOST', 'GIANT', 'GIFT', 'GILD', 'GILL', 'GILT', 'GIRL',
  'GIRTH', 'GIST', 'GIVE', 'GIVEN', 'GLAD', 'GLADE', 'GLAND', 'GLARE', 'GLASS', 'GLAZE',
  'GLEAM', 'GLEAN', 'GLIDE', 'GLINT', 'GLOBE', 'GLOOM', 'GLORY', 'GLOSS', 'GLOVE', 'GLOW',
  'GLUE', 'GLUM', 'GLUT', 'GNAT', 'GNAW', 'GOAD', 'GOAL', 'GOAT', 'GOLD', 'GOLF',
  'GONE', 'GOOD', 'GOOF', 'GOOSE', 'GORE', 'GORGE', 'GOSPEL', 'GOSSIP', 'GOTH', 'GOUGE',
  'GOURD', 'GOWN', 'GRAB', 'GRACE', 'GRADE', 'GRAFT', 'GRAIN', 'GRAND', 'GRANT', 'GRAPE',
  'GRAPH', 'GRASP', 'GRASS', 'GRATE', 'GRAVE', 'GRAVY', 'GRAY', 'GRAZE', 'GREAT', 'GREED',
  'GREEN', 'GREET', 'GREW', 'GREY', 'GRID', 'GRIEF', 'GRILL', 'GRIM', 'GRIME', 'GRIN',
  'GRIND', 'GRIP', 'GRIT', 'GROAN', 'GROOM', 'GROPE', 'GROSS', 'GROUP', 'GROUT', 'GROVE',
  'GROW', 'GROWL', 'GROWN', 'GRUB', 'GRUEL', 'GRUFF', 'GRUNT', 'GUARD', 'GUESS', 'GUEST',
  'GUIDE', 'GUILD', 'GUILE', 'GUILT', 'GUISE', 'GULF', 'GULL', 'GULP', 'GUMS', 'GURU',
  'GUSH', 'GUST', 'GUSTO', 'GUTS', 'GUYS', 'HABIT', 'HACK', 'HAIL', 'HAIR', 'HALE',
  'HALF', 'HALL', 'HALO', 'HALT', 'HALVE', 'HAND', 'HANG', 'HARD', 'HARE', 'HARK',
  'HARM', 'HARP', 'HARSH', 'HART', 'HASH', 'HASTE', 'HASTY', 'HATCH', 'HATE', 'HAUL',
  'HAUNT', 'HAVE', 'HAVEN', 'HAWK', 'HAZE', 'HAZY', 'HEAD', 'HEAL', 'HEAP', 'HEAR',
  'HEART', 'HEAT', 'HEATH', 'HEAVE', 'HEAVY', 'HEDGE', 'HEED', 'HEEL', 'HEFT', 'HEIR',
  'HELD', 'HELL', 'HELM', 'HELP', 'HEMP', 'HERB', 'HERD', 'HERE', 'HERO', 'HERS',
  'HIDE', 'HIGH', 'HIKE', 'HILL', 'HILT', 'HIND', 'HINT', 'HIRE', 'HISS', 'HIVE',
  'HOARD', 'HOAX', 'HOBBY', 'HOCK', 'HOLD', 'HOLE', 'HOLY', 'HOME', 'HONE', 'HONEY',
  'HONK', 'HONOR', 'HOOD', 'HOOF', 'HOOK', 'HOOP', 'HOOT', 'HOPE', 'HORN', 'HORSE',
  'HOSE', 'HOST', 'HOTEL', 'HOUND', 'HOUR', 'HOUSE', 'HOVER', 'HOWL', 'HUBS', 'HUFF',
  'HUGE', 'HULA', 'HULK', 'HULL', 'HUMAN', 'HUMID', 'HUMOR', 'HUMP', 'HUNCH', 'HUNG',
  'HUNK', 'HUNT', 'HURL', 'HURRY', 'HURT', 'HUSH', 'HUSK', 'HYMN', 'ICED', 'ICON',
  'IDEA', 'IDEAL', 'IDLE', 'IDOL', 'IGLOO', 'IMAGE', 'IMBUE', 'IMPEL', 'IMPLY', 'INANE',
  'INCH', 'INDEX', 'INDIE', 'INEPT', 'INERT', 'INFER', 'INGOT', 'INNER', 'INPUT', 'INTER',
  'INTO', 'INTRO', 'IONIC', 'IRATE', 'IRIS', 'IRON', 'IRONY', 'ISLE', 'ISSUE', 'ITCH',
  'ITEM', 'IVORY', 'JACK', 'JADE', 'JAIL', 'JAMB', 'JARS', 'JAVA', 'JAWS', 'JAZZ',
  'JEAN', 'JEEP', 'JEER', 'JELLY', 'JERK', 'JEST', 'JETS', 'JEWEL', 'JIBE', 'JILT',
  'JINX', 'JIVE', 'JOBS', 'JOCK', 'JOIN', 'JOINT', 'JOIST', 'JOKE', 'JOKER', 'JOLLY',
  'JOLT', 'JOUST', 'JOWL', 'JOYS', 'JUDGE', 'JUICE', 'JUICY', 'JUMBO', 'JUMP', 'JUNE',
  'JUNK', 'JURY', 'JUST', 'JUTE', 'KALE', 'KAYAK', 'KEEL', 'KEEN', 'KEEP', 'KELP',
  'KEMP', 'KENO', 'KEPT', 'KERB', 'KERN', 'KEYS', 'KHAKI', 'KICK', 'KIDS', 'KILL',
  'KILN', 'KILT', 'KIND', 'KING', 'KINK', 'KISS', 'KITE', 'KITH', 'KIWI', 'KNACK',
  'KNAVE', 'KNEAD', 'KNEE', 'KNEEL', 'KNELT', 'KNEW', 'KNIFE', 'KNIT', 'KNOB', 'KNOCK',
  'KNOLL', 'KNOT', 'KNOW', 'KNOWN', 'KOALA', 'LABEL', 'LABOR', 'LACE', 'LACK', 'LADE',
  'LADEN', 'LADLE', 'LADY', 'LAID', 'LAIN', 'LAIR', 'LAKE', 'LAMB', 'LAME', 'LAMP',
  'LAND', 'LANE', 'LANK', 'LAPS', 'LAPSE', 'LARD', 'LARGE', 'LARK', 'LARVA', 'LASER',
  'LASH', 'LASS', 'LAST', 'LATCH', 'LATE', 'LATER', 'LATHE', 'LAUD', 'LAUGH', 'LAVA',
  'LAWN', 'LAWS', 'LAYER', 'LAZE', 'LAZY', 'LEAD', 'LEAF', 'LEAK', 'LEAN', 'LEAP',
  'LEARN', 'LEASE', 'LEASH', 'LEAST', 'LEAVE', 'LEDGE', 'LEECH', 'LEEK', 'LEER', 'LEFT',
  'LEGAL', 'LEMON', 'LEMUR', 'LEND', 'LENS', 'LENT', 'LESS', 'LEST', 'LEVEL', 'LEVER',
  'LIAR', 'LICE', 'LICK', 'LIDS', 'LIED', 'LIEN', 'LIFE', 'LIFT', 'LIKE', 'LILT',
  'LILY', 'LIMB', 'LIME', 'LIMIT', 'LIMP', 'LINE', 'LINEN', 'LINER', 'LINGO', 'LINK',
  'LINT', 'LION', 'LIPS', 'LISP', 'LIST', 'LITE', 'LIVE', 'LIVER', 'LIVID', 'LLAMA',
  'LOAD', 'LOAF', 'LOAM', 'LOAN', 'LOBBY', 'LOBE', 'LOCAL', 'LOCK', 'LOCUS', 'LODGE',
  'LOFT', 'LOFTY', 'LOGIC', 'LOGIN', 'LOIN', 'LONE', 'LONG', 'LOOK', 'LOOM', 'LOON',
  'LOOP', 'LOOSE', 'LOOT', 'LOPE', 'LORD', 'LORE', 'LOSE', 'LOSS', 'LOST', 'LOTH',
  'LOTS', 'LOUD', 'LOUT', 'LOVE', 'LOVER', 'LOWER', 'LOWLY', 'LOYAL', 'LUCID', 'LUCK',
  'LUCKY', 'LUCRE', 'LULL', 'LUMP', 'LUNAR', 'LUNCH', 'LUNG', 'LUNGE', 'LURE', 'LURK',
  'LUSH', 'LUST', 'LUTE', 'LUXE', 'LYING', 'LYMPH', 'LYNCH', 'LYRIC', 'MACE', 'MACRO',
  'MADE', 'MAGIC', 'MAGMA', 'MAID', 'MAIL', 'MAIM', 'MAIN', 'MAIZE', 'MAJOR', 'MAKE',
  'MAKER', 'MALE', 'MALL', 'MALT', 'MAMA', 'MANE', 'MANGO', 'MANIA', 'MANIC', 'MANOR',
  'MANY', 'MAPLE', 'MARCH', 'MARE', 'MARK', 'MARRY', 'MARSH', 'MART', 'MASH', 'MASK',
  'MASS', 'MAST', 'MATE', 'MATH', 'MATTE', 'MAUL', 'MAUVE', 'MAXIM', 'MAYOR', 'MAZE',
  'MEAD', 'MEAL', 'MEAN', 'MEANT', 'MEAT', 'MEDAL', 'MEDIA', 'MEEK', 'MEET', 'MELD',
  'MELON', 'MELT', 'MEMO', 'MEND', 'MENU', 'MERCY', 'MERE', 'MERGE', 'MERIT', 'MERRY',
  'MESH', 'MESS', 'METAL', 'METER', 'METRO', 'MICRO', 'MIDGE', 'MIDST', 'MIGHT', 'MILD',
  'MILE', 'MILK', 'MILL', 'MIME', 'MIMIC', 'MINCE', 'MIND', 'MINE', 'MINER', 'MINI',
  'MINK', 'MINOR', 'MINT', 'MINUS', 'MIRE', 'MIRTH', 'MIST', 'MITE', 'MITT', 'MIXED',
  'MIXER', 'MOAN', 'MOAT', 'MOCK', 'MODE', 'MODEL', 'MODEM', 'MOIST', 'MOLD', 'MOLE',
  'MOLL', 'MOLT', 'MOMMY', 'MONEY', 'MONK', 'MONTH', 'MOOD', 'MOON', 'MOOR', 'MOOT',
  'MOPE', 'MORAL', 'MORE', 'MORN', 'MORPH', 'MOSS', 'MOST', 'MOTEL', 'MOTH', 'MOTOR',
  'MOTTO', 'MOULD', 'MOUND', 'MOUNT', 'MOURN', 'MOUSE', 'MOUTH', 'MOVE', 'MOVIE', 'MOWN',
  'MUCH', 'MUCK', 'MUDDY', 'MUFF', 'MUGS', 'MULE', 'MULL', 'MUMMY', 'MUNCH', 'MURAL',
  'MURK', 'MUSE', 'MUSH', 'MUSIC', 'MUSK', 'MUST', 'MUTE', 'MUTT', 'MYTH', 'NAIL',
  'NAIVE', 'NAME', 'NAPE', 'NAPS', 'NASAL', 'NASTY', 'NATAL', 'NAVAL', 'NAVE', 'NAVY',
  'NEAR', 'NEAT', 'NECK', 'NEED', 'NEON', 'NERD', 'NERVE', 'NEST', 'NETS', 'NEVER',
  'NEWLY', 'NEWS', 'NEWT', 'NEXT', 'NICE', 'NICHE', 'NICK', 'NIECE', 'NIGH', 'NIGHT',
  'NINE', 'NINTH', 'NIPS', 'NOBLE', 'NODS', 'NOEL', 'NOISE', 'NOISY', 'NOMAD', 'NONE',
  'NOOK', 'NOON', 'NORM', 'NORTH', 'NOSE', 'NOSY', 'NOTCH', 'NOTE', 'NOTES', 'NOUN',
  'NOVA', 'NOVEL', 'NUDGE', 'NULL', 'NUMB', 'NURSE', 'NUTS', 'NYLON', 'OAKS', 'OARS',
  'OASIS', 'OATH', 'OATS', 'OBEY', 'OBJECT', 'OBOE', 'OCCUR', 'OCEAN', 'ODDS', 'ODOR',
  'OFFER', 'OFTEN', 'OGLE', 'OILS', 'OILY', 'OKAY', 'OLDER', 'OLIVE', 'OMEN', 'OMIT',
  'ONCE', 'ONION', 'ONLY', 'ONTO', 'ONUS', 'OOZE', 'OPAL', 'OPEN', 'OPERA', 'OPTIC',
  'ORAL', 'ORBIT', 'ORDER', 'ORGAN', 'OTHER', 'OTTER', 'OUGHT', 'OUNCE', 'OURS', 'OUST',
  'OUTER', 'OUTGO', 'OVAL', 'OVEN', 'OVER', 'OVERT', 'OWED', 'OWES', 'OWLS', 'OWNER',
  'OXEN', 'OXIDE', 'OZONE', 'PACE', 'PACK', 'PACT', 'PADS', 'PAGE', 'PAID', 'PAIL',
  'PAIN', 'PAINT', 'PAIR', 'PALE', 'PALM', 'PALS', 'PANE', 'PANEL', 'PANG', 'PANIC',
  'PANSY', 'PANT', 'PAPA', 'PAPER', 'PARE', 'PARK', 'PART', 'PASS', 'PAST', 'PASTE',
  'PASTY', 'PATCH', 'PATE', 'PATH', 'PATIO', 'PATSY', 'PATTY', 'PAUSE', 'PAVE', 'PAWL',
  'PAWN', 'PAWS', 'PAYS', 'PEACE', 'PEACH', 'PEAK', 'PEAL', 'PEAR', 'PEARL', 'PEAS',
  'PEAT', 'PECK', 'PEDAL', 'PEEK', 'PEEL', 'PEEP', 'PEER', 'PELT', 'PEND', 'PENNY',
  'PENT', 'PEON', 'PERCH', 'PERIL', 'PERK', 'PERKY', 'PERM', 'PERT', 'PEST', 'PETS',
  'PHASE', 'PHONE', 'PHONY', 'PHOTO', 'PIANO', 'PICK', 'PIECE', 'PIER', 'PIETY', 'PIGS',
  'PIKE', 'PILE', 'PILL', 'PILOT', 'PIMP', 'PINCH', 'PINE', 'PING', 'PINK', 'PINS',
  'PINT', 'PIPE', 'PIQUE', 'PITA', 'PITCH', 'PITH', 'PITHY', 'PIVOT', 'PIXEL', 'PIXIE',
  'PIZZA', 'PLACE', 'PLAID', 'PLAIN', 'PLAIT', 'PLANE', 'PLANK', 'PLANT', 'PLATE', 'PLAY',
  'PLAZA', 'PLEA', 'PLEAD', 'PLEAT', 'PLIED', 'PLIER', 'PLOD', 'PLOP', 'PLOT', 'PLOW',
  'PLOY', 'PLUCK', 'PLUG', 'PLUM', 'PLUMB', 'PLUME', 'PLUMP', 'PLUNGE', 'PLUS', 'PLUSH',
  'POACH', 'POCK', 'PODS', 'POEM', 'POET', 'POINT', 'POISE', 'POKE', 'POKY', 'POLAR',
  'POLE', 'POLL', 'POLO', 'POLYP', 'POMP', 'POND', 'PONY', 'POOL', 'POOR', 'POPE',
  'PORE', 'PORK', 'PORT', 'POSE', 'POSH', 'POST', 'POSY', 'POUCH', 'POUND', 'POUR',
  'POUT', 'POWER', 'PRAM', 'PRANK', 'PRAY', 'PREP', 'PRESS', 'PREY', 'PRICE', 'PRICK',
  'PRIDE', 'PRIED', 'PRIME', 'PRIMO', 'PRINT', 'PRIOR', 'PRISM', 'PRIVY', 'PRIZE', 'PROBE',
  'PROD', 'PROM', 'PRONE', 'PRONG', 'PROOF', 'PROP', 'PROSE', 'PROUD', 'PROVE', 'PROWL',
  'PROXY', 'PRUDE', 'PRUNE', 'PSALM', 'PUBS', 'PUCK', 'PUFF', 'PUGS', 'PULL', 'PULP',
  'PULSE', 'PUMA', 'PUMP', 'PUNCH', 'PUNK', 'PUNS', 'PUPA', 'PUPIL', 'PUPPY', 'PURE',
  'PURGE', 'PURL', 'PURR', 'PURSE', 'PUSH', 'PUSS', 'PUTT', 'PYRE', 'QUACK', 'QUAD',
  'QUAFF', 'QUAIL', 'QUAKE', 'QUALM', 'QUART', 'QUASH', 'QUASI', 'QUAY', 'QUEEN', 'QUEER',
  'QUELL', 'QUERY', 'QUEST', 'QUEUE', 'QUICK', 'QUID', 'QUIET', 'QUILL', 'QUILT', 'QUIRK',
  'QUIT', 'QUITE', 'QUOTA', 'QUOTE', 'RACE', 'RACK', 'RADAR', 'RADII', 'RADIO', 'RADIX',
  'RAFT', 'RAGE', 'RAID', 'RAIL', 'RAIN', 'RAISE', 'RAJA', 'RAKE', 'RALLY', 'RAMP',
  'RAMS', 'RANCH', 'RAND', 'RANGE', 'RANGY', 'RANK', 'RANT', 'RAPE', 'RAPID', 'RARE',
  'RASH', 'RASP', 'RATE', 'RATIO', 'RATS', 'RAVE', 'RAVEN', 'RAWLY', 'RAYS', 'RAZE',
  'RAZOR', 'REACH', 'REACT', 'READ', 'READY', 'REAL', 'REALM', 'REAM', 'REAP', 'REAR',
  'REBEL', 'REBUS', 'REBUT', 'RECAP', 'RECUR', 'REED', 'REEF', 'REEK', 'REEL', 'REFER',
  'REFIT', 'REGAL', 'REIGN', 'REIN', 'RELAX', 'RELAY', 'RELIC', 'RELY', 'REMIT', 'REND',
  'RENEW', 'RENT', 'REPAY', 'REPEL', 'REPLY', 'RESET', 'RESIN', 'REST', 'RETRO', 'RETRY',
  'REUSE', 'REVEL', 'REVUE', 'RHINO', 'RHYME', 'RICE', 'RICH', 'RICK', 'RIDE', 'RIDER',
  'RIDGE', 'RIFE', 'RIFF', 'RIFLE', 'RIFT', 'RIGHT', 'RIGID', 'RIGOR', 'RILE', 'RILL',
  'RIME', 'RIND', 'RING', 'RINK', 'RINSE', 'RIOT', 'RIPE', 'RIPEN', 'RISE', 'RISEN',
  'RISK', 'RISKY', 'RITE', 'RIVAL', 'RIVER', 'RIVET', 'ROAD', 'ROAM', 'ROAN', 'ROAR',
  'ROAST', 'ROBE', 'ROBIN', 'ROBOT', 'ROCK', 'ROCKY', 'RODE', 'RODEO', 'ROGUE', 'ROLE',
  'ROLL', 'ROMAN', 'ROMP', 'ROOF', 'ROOK', 'ROOM', 'ROOMY', 'ROOST', 'ROOT', 'ROPE',
  'ROSE', 'ROSY', 'ROTE', 'ROTS', 'ROUGE', 'ROUGH', 'ROUND', 'ROUSE', 'ROUTE', 'ROVE',
  'ROVER', 'ROWAN', 'ROWDY', 'ROYAL', 'RUBY', 'RUCK', 'RUDDY', 'RUDE', 'RUFF', 'RUGS',
  'RUIN', 'RULE', 'RULER', 'RUMBA', 'RUMP', 'RUNE', 'RUNG', 'RUNS', 'RUNT', 'RURAL',
  'RUSE', 'RUSH', 'RUSK', 'RUST', 'RUSTY', 'RUTS', 'SABLE', 'SABOT', 'SACK', 'SACRA',
  'SADLY', 'SAFE', 'SAFER', 'SAGA', 'SAGE', 'SAID', 'SAIL', 'SAINT', 'SAKE', 'SALAD',
  'SALE', 'SALLY', 'SALON', 'SALSA', 'SALT', 'SALTY', 'SALVE', 'SALVO', 'SAME', 'SAND',
  'SANDY', 'SANE', 'SANG', 'SANK', 'SANS', 'SAPS', 'SARI', 'SASH', 'SASSY', 'SATE',
  'SATIN', 'SATYR', 'SAUCE', 'SAUCY', 'SAUNA', 'SAUTE', 'SAVE', 'SAVOR', 'SAVOY', 'SAVVY',
  'SAWN', 'SAWS', 'SAYS', 'SCAB', 'SCALD', 'SCALE', 'SCALP', 'SCALY', 'SCAM', 'SCAMP',
  'SCAN', 'SCANT', 'SCAR', 'SCARE', 'SCARF', 'SCARP', 'SCARY', 'SCENE', 'SCENT', 'SCION',
  'SCOFF', 'SCOLD', 'SCONE', 'SCOOP', 'SCOOT', 'SCOPE', 'SCORE', 'SCORN', 'SCOT', 'SCOUR',
  'SCOUT', 'SCOWL', 'SCRAM', 'SCRAP', 'SCREW', 'SCRIM', 'SCRIP', 'SCRUB', 'SCUD', 'SCUFF',
  'SCULL', 'SCUM', 'SEAL', 'SEAM', 'SEAMY', 'SEAR', 'SEAT', 'SECT', 'SEED', 'SEEDY',
  'SEEK', 'SEEM', 'SEEN', 'SEEP', 'SEER', 'SEIZE', 'SELF', 'SELL', 'SEMI', 'SEND',
  'SENSE', 'SENT', 'SEPAL', 'SEPIA', 'SEPT', 'SERF', 'SERGE', 'SERIF', 'SERUM', 'SERVE',
  'SERVO', 'SETS', 'SETUP', 'SEVEN', 'SEVER', 'SEWED', 'SEWER', 'SHACK', 'SHADE', 'SHADY',
  'SHAFT', 'SHAG', 'SHAKE', 'SHAKY', 'SHALE', 'SHALL', 'SHALT', 'SHAME', 'SHANK', 'SHAPE',
  'SHARD', 'SHARE', 'SHARK', 'SHARP', 'SHAVE', 'SHAWL', 'SHEAF', 'SHEAR', 'SHED', 'SHEEN',
  'SHEEP', 'SHEER', 'SHEET', 'SHEIK', 'SHELF', 'SHELL', 'SHIFT', 'SHIM', 'SHIN', 'SHINE',
  'SHINY', 'SHIP', 'SHIRE', 'SHIRK', 'SHIRT', 'SHIV', 'SHOAL', 'SHOCK', 'SHOD', 'SHOE',
  'SHONE', 'SHOOK', 'SHOOT', 'SHOP', 'SHORE', 'SHORN', 'SHORT', 'SHOT', 'SHOUT', 'SHOVE',
  'SHOW', 'SHOWN', 'SHOWY', 'SHRED', 'SHREW', 'SHRUB', 'SHRUG', 'SHUCK', 'SHUN', 'SHUNT',
  'SHUT', 'SHYLY', 'SICK', 'SIDE', 'SIDLE', 'SIEGE', 'SIEVE', 'SIFT', 'SIGH', 'SIGHT',
  'SIGMA', 'SIGN', 'SILK', 'SILKY', 'SILL', 'SILLY', 'SILO', 'SILT', 'SINCE', 'SINE',
  'SINEW', 'SING', 'SINGE', 'SINK', 'SIRE', 'SIREN', 'SISSY', 'SITE', 'SITS', 'SIXTH',
  'SIXTY', 'SIZE', 'SIZED', 'SKATE', 'SKEET', 'SKEIN', 'SKEW', 'SKID', 'SKIFF', 'SKILL',
  'SKIM', 'SKIMP', 'SKIN', 'SKIP', 'SKIRT', 'SKIT', 'SKULK', 'SKULL', 'SKUNK', 'SLAB',
  'SLACK', 'SLAG', 'SLAIN', 'SLAM', 'SLANG', 'SLANT', 'SLAP', 'SLASH', 'SLAT', 'SLATE',
  'SLAVE', 'SLAY', 'SLED', 'SLEEK', 'SLEEP', 'SLEET', 'SLEPT', 'SLICE', 'SLICK', 'SLID',
  'SLIDE', 'SLIM', 'SLIME', 'SLIMY', 'SLING', 'SLINK', 'SLIP', 'SLIT', 'SLOB', 'SLOE',
  'SLOG', 'SLOP', 'SLOPE', 'SLOSH', 'SLOT', 'SLOTH', 'SLOW', 'SLUG', 'SLUM', 'SLUMP',
  'SLUNG', 'SLUNK', 'SLUR', 'SLURP', 'SLUSH', 'SMACK', 'SMALL', 'SMART', 'SMASH', 'SMEAR',
  'SMELL', 'SMELT', 'SMILE', 'SMIRK', 'SMITE', 'SMITH', 'SMOCK', 'SMOKE', 'SMOKY', 'SMOTE',
  'SNACK', 'SNAG', 'SNAIL', 'SNAKE', 'SNAKY', 'SNAP', 'SNARE', 'SNARL', 'SNEAK', 'SNEER',
  'SNIDE', 'SNIFF', 'SNIP', 'SNIPE', 'SNOB', 'SNOOP', 'SNORE', 'SNORT', 'SNOUT', 'SNOW',
  'SNOWY', 'SNUB', 'SNUCK', 'SNUG', 'SOAK', 'SOAP', 'SOAPY', 'SOAR', 'SOBS', 'SOCK',
  'SODA', 'SOFA', 'SOFT', 'SOGGY', 'SOIL', 'SOLAR', 'SOLD', 'SOLE', 'SOLID', 'SOLO',
  'SOLVE', 'SOME', 'SONAR', 'SONG', 'SONIC', 'SOON', 'SOOT', 'SOOTH', 'SOOTY', 'SORE',
  'SORRY', 'SORT', 'SOUL', 'SOUND', 'SOUP', 'SOUR', 'SOUTH', 'SOWN', 'SOWS', 'SPACE',
  'SPADE', 'SPAN', 'SPANK', 'SPAR', 'SPARE', 'SPARK', 'SPASM', 'SPAT', 'SPATE', 'SPAWN',
  'SPEAK', 'SPEAR', 'SPEC', 'SPECK', 'SPEED', 'SPELL', 'SPEND', 'SPENT', 'SPERM', 'SPICE',
  'SPICY', 'SPIED', 'SPIEL', 'SPIKE', 'SPIKY', 'SPILL', 'SPIN', 'SPINE', 'SPINY', 'SPIRE',
  'SPIT', 'SPITE', 'SPLAT', 'SPLIT', 'SPOIL', 'SPOKE', 'SPOOF', 'SPOOK', 'SPOOL', 'SPOON',
  'SPORE', 'SPORT', 'SPOT', 'SPOUT', 'SPRAT', 'SPRAY', 'SPREE', 'SPRIG', 'SPUD', 'SPUME',
  'SPUN', 'SPUNK', 'SPUR', 'SPURN', 'SPURT', 'SQUAB', 'SQUAD', 'SQUAT', 'SQUAW', 'SQUIB',
  'SQUID', 'STAB', 'STACK', 'STAFF', 'STAGE', 'STAG', 'STAID', 'STAIN', 'STAIR', 'STAKE',
  'STALE', 'STALK', 'STALL', 'STAMP', 'STAND', 'STANK', 'STAR', 'STARE', 'STARK', 'START',
  'STASH', 'STATE', 'STAVE', 'STAY', 'STEAD', 'STEAK', 'STEAL', 'STEAM', 'STEED', 'STEEL',
  'STEEP', 'STEER', 'STEM', 'STEP', 'STERN', 'STEW', 'STICK', 'STIFF', 'STILL', 'STILT',
  'STING', 'STINK', 'STINT', 'STIR', 'STOCK', 'STOIC', 'STOKE', 'STOLE', 'STOMP', 'STONE',
  'STONY', 'STOOD', 'STOOL', 'STOOP', 'STOP', 'STORE', 'STORK', 'STORM', 'STORY', 'STOUT',
  'STOVE', 'STOW', 'STRAP', 'STRAW', 'STRAY', 'STRIP', 'STRUT', 'STUB', 'STUCK', 'STUD',
  'STUDY', 'STUFF', 'STUMP', 'STUNG', 'STUNK', 'STUNT', 'STYLE', 'SUAVE', 'SUCH', 'SUCK',
  'SUDS', 'SUEDE', 'SUGAR', 'SUIT', 'SUITE', 'SULK', 'SULKY', 'SULLY', 'SUMAC', 'SUMP',
  'SUMS', 'SUNG', 'SUNK', 'SUNNY', 'SUPER', 'SURER', 'SURF', 'SURGE', 'SURLY', 'SUSHI',
  'SWAB', 'SWAG', 'SWAM', 'SWAMI', 'SWAMP', 'SWAN', 'SWANK', 'SWAP', 'SWARM', 'SWAT',
  'SWATH', 'SWAY', 'SWEAR', 'SWEAT', 'SWEEP', 'SWEET', 'SWELL', 'SWEPT', 'SWIFT', 'SWIG',
  'SWILL', 'SWIM', 'SWINE', 'SWING', 'SWIPE', 'SWIRL', 'SWISH', 'SWISS', 'SWOON', 'SWOOP',
  'SWORD', 'SWORE', 'SWORN', 'SWUNG', 'SYLPH', 'SYNOD', 'SYRUP', 'TABBY', 'TABLE', 'TABOO',
  'TACIT', 'TACK', 'TACKY', 'TACO', 'TACT', 'TAFFY', 'TAIL', 'TAINT', 'TAKE', 'TAKEN',
  'TALE', 'TALK', 'TALL', 'TALLY', 'TALON', 'TAME', 'TAMER', 'TAMP', 'TANG', 'TANGO',
  'TANGY', 'TANK', 'TAPE', 'TAPER', 'TAPIR', 'TAPS', 'TARDY', 'TARE', 'TARN', 'TAROT',
  'TARP', 'TARRY', 'TART', 'TASK', 'TASTE', 'TASTY', 'TATTY', 'TAUNT', 'TAUT', 'TAWNY',
  'TAXI', 'TEACH', 'TEAK', 'TEAL', 'TEAM', 'TEAR', 'TEASE', 'TECH', 'TEDDY', 'TEEM',
  'TEEN', 'TEENS', 'TEETH', 'TELL', 'TEMPO', 'TEMPT', 'TEND', 'TENET', 'TENOR', 'TENSE',
  'TENT', 'TENTH', 'TEPID', 'TERM', 'TERMS', 'TERN', 'TERRA', 'TERSE', 'TEST', 'TESTY',
  'TEXT', 'THANK', 'THAT', 'THAW', 'THEE', 'THEFT', 'THEIR', 'THEM', 'THEME', 'THEN',
  'THERE', 'THESE', 'THETA', 'THEY', 'THICK', 'THIEF', 'THIGH', 'THIN', 'THING', 'THINK',
  'THIRD', 'THIS', 'THONG', 'THORN', 'THOSE', 'THREE', 'THREW', 'THROB', 'THROW', 'THRUM',
  'THUD', 'THUG', 'THUMB', 'THUMP', 'THUS', 'THYME', 'TIARA', 'TIBIA', 'TICK', 'TIDAL',
  'TIDE', 'TIDY', 'TIED', 'TIER', 'TIES', 'TIGER', 'TIGHT', 'TILE', 'TILL', 'TILT',
  'TIME', 'TIMER', 'TIMID', 'TINE', 'TINGE', 'TINNY', 'TINT', 'TINY', 'TIPS', 'TIPSY',
  'TIRE', 'TIRED', 'TITAN', 'TITHE', 'TITLE', 'TOAD', 'TOAST', 'TODAY', 'TODDY', 'TOFF',
  'TOGA', 'TOIL', 'TOKEN', 'TOLD', 'TOLL', 'TOMB', 'TOME', 'TONAL', 'TONE', 'TONG',
  'TONIC', 'TONS', 'TOOK', 'TOOL', 'TOOT', 'TOOTH', 'TOPAZ', 'TOPIC', 'TORCH', 'TORE',
  'TORN', 'TORSO', 'TORT', 'TORUS', 'TOSS', 'TOTAL', 'TOTE', 'TOTEM', 'TOUCH', 'TOUGH',
  'TOUR', 'TOUT', 'TOWEL', 'TOWER', 'TOWN', 'TOXIC', 'TOXIN', 'TOYS', 'TRACE', 'TRACK',
  'TRACT', 'TRADE', 'TRAIL', 'TRAIN', 'TRAIT', 'TRAM', 'TRAMP', 'TRAP', 'TRASH', 'TRAWL',
  'TRAY', 'TREAD', 'TREAT', 'TREE', 'TREK', 'TREND', 'TRESS', 'TRIAD', 'TRIAL', 'TRIBE',
  'TRICK', 'TRIED', 'TRIER', 'TRIG', 'TRIM', 'TRIO', 'TRIP', 'TRIPE', 'TRITE', 'TROD',
  'TROLL', 'TROOP', 'TROPE', 'TROT', 'TROTH', 'TROUT', 'TROVE', 'TRUCE', 'TRUCK', 'TRUE',
  'TRULY', 'TRUMP', 'TRUNK', 'TRUSS', 'TRUST', 'TRUTH', 'TRYST', 'TUBA', 'TUBE', 'TUCK',
  'TUFT', 'TUG', 'TULIP', 'TULLE', 'TUMOR', 'TUNA', 'TUNE', 'TUNER', 'TUNIC', 'TURBO',
  'TURF', 'TURN', 'TUSK', 'TUTOR', 'TUTU', 'TWANG', 'TWEAK', 'TWEED', 'TWEET', 'TWICE',
  'TWIG', 'TWILL', 'TWIN', 'TWINE', 'TWIRL', 'TWIST', 'TWIT', 'TYING', 'TYPE', 'TYPO',
  'UDDER', 'ULCER', 'ULTRA', 'UMBER', 'UMBRA', 'UNCLE', 'UNCUT', 'UNDER', 'UNDID', 'UNDO',
  'UNDUE', 'UNFED', 'UNFIT', 'UNIFY', 'UNION', 'UNIT', 'UNITE', 'UNITY', 'UNLIT', 'UNMET',
  'UNSET', 'UNTIE', 'UNTIL', 'UNWED', 'UNZIP', 'UPON', 'UPPER', 'UPSET', 'URBAN', 'URGE',
  'URINE', 'USAGE', 'USED', 'USER', 'USHER', 'USING', 'USUAL', 'USURP', 'UTTER', 'VAGUE',
  'VAIN', 'VALE', 'VALID', 'VALOR', 'VALUE', 'VALVE', 'VAMP', 'VANE', 'VAPID', 'VAPOR',
  'VARY', 'VASE', 'VAST', 'VATS', 'VAULT', 'VAUNT', 'VEAL', 'VEER', 'VEIL', 'VEIN',
  'VELDT', 'VENOM', 'VENT', 'VENUE', 'VERB', 'VERGE', 'VERSE', 'VERSO', 'VERVE', 'VEST',
  'VETO', 'VEXED', 'VIAL', 'VIBE', 'VICAR', 'VICE', 'VIDEO', 'VIEW', 'VIGIL', 'VIGOR',
  'VILE', 'VILLA', 'VINE', 'VINYL', 'VIOLA', 'VIPER', 'VIRAL', 'VIRUS', 'VISA', 'VISE',
  'VISIT', 'VISOR', 'VISTA', 'VITAL', 'VIVID', 'VIXEN', 'VOCAL', 'VODKA', 'VOGUE', 'VOICE',
  'VOID', 'VOILA', 'VOLT', 'VOTE', 'VOTER', 'VOUCH', 'VOWED', 'VOWEL', 'VYING', 'WACKY',
  'WADE', 'WAFER', 'WAFT', 'WAGE', 'WAGER', 'WAGON', 'WAIF', 'WAIL', 'WAIST', 'WAIT',
  'WAIVE', 'WAKE', 'WAKEN', 'WALK', 'WALL', 'WALTZ', 'WAND', 'WANE', 'WANT', 'WARD',
  'WARE', 'WARM', 'WARN', 'WARP', 'WART', 'WARY', 'WASH', 'WASP', 'WASTE', 'WATCH',
  'WATER', 'WATT', 'WAVE', 'WAVER', 'WAVY', 'WAXED', 'WAXEN', 'WAYS', 'WEAK', 'WEAL',
  'WEAN', 'WEAR', 'WEARY', 'WEAVE', 'WEBB', 'WEDGE', 'WEED', 'WEEDY', 'WEEK', 'WEEP',
  'WEIGH', 'WEIR', 'WEIRD', 'WELD', 'WELL', 'WELSH', 'WELT', 'WEND', 'WENT', 'WEPT',
  'WERE', 'WEST', 'WHACK', 'WHALE', 'WHARF', 'WHAT', 'WHEAT', 'WHEEL', 'WHELP', 'WHEN',
  'WHERE', 'WHICH', 'WHIFF', 'WHILE', 'WHIM', 'WHINE', 'WHINY', 'WHIP', 'WHIR', 'WHIRL',
  'WHISK', 'WHITE', 'WHOLE', 'WHOOP', 'WHOSE', 'WICK', 'WIDE', 'WIDEN', 'WIDER', 'WIDOW',
  'WIDTH', 'WIELD', 'WIFE', 'WIGHT', 'WILD', 'WILE', 'WILL', 'WILT', 'WILY', 'WIMP',
  'WINCE', 'WINCH', 'WIND', 'WINDY', 'WINE', 'WING', 'WINK', 'WINO', 'WIPE', 'WIRE',
  'WIRY', 'WISE', 'WISH', 'WISP', 'WISPY', 'WITCH', 'WITH', 'WITHE', 'WITTY', 'WIVE',
  'WOKE', 'WOKEN', 'WOLF', 'WOMAN', 'WOMB', 'WOMEN', 'WONK', 'WONT', 'WOOD', 'WOODY',
  'WOOF', 'WOOL', 'WOOLY', 'WOOZY', 'WORD', 'WORDY', 'WORE', 'WORK', 'WORLD', 'WORM',
  'WORMY', 'WORN', 'WORRY', 'WORSE', 'WORST', 'WORTH', 'WOULD', 'WOUND', 'WOVEN', 'WOWS',
  'WRACK', 'WRAP', 'WRATH', 'WREAK', 'WRECK', 'WREN', 'WREST', 'WRING', 'WRIST', 'WRITE',
  'WRONG', 'WROTE', 'WRUNG', 'WRYLY', 'YACHT', 'YANK', 'YARD', 'YARN', 'YAWL', 'YAWN',
  'YAWP', 'YEAR', 'YEARN', 'YEAST', 'YELL', 'YELP', 'YIELD', 'YODEL', 'YOKE', 'YOKEL',
  'YOLK', 'YOUNG', 'YOUR', 'YOUTH', 'YOWL', 'YULE', 'ZANY', 'ZEAL', 'ZEBRA', 'ZERO',
  'ZEST', 'ZESTY', 'ZINC', 'ZING', 'ZONE', 'ZONED', 'ZOOM',
];

const PROCEDURAL_HIVE_SEEDS: { letters: string[]; title: string }[] = [
  { letters: ['T', 'R', 'A', 'I', 'N', 'E', 'S'], title: 'Express Rail' },
  { letters: ['S', 'T', 'A', 'R', 'L', 'E', 'N'], title: 'Starlight' },
  { letters: ['C', 'R', 'E', 'A', 'T', 'I', 'N'], title: 'Invention' },
  { letters: ['P', 'A', 'R', 'T', 'I', 'E', 'S'], title: 'Celebration' },
  { letters: ['B', 'R', 'A', 'N', 'C', 'H', 'E'], title: 'Forest Canopy' },
  { letters: ['S', 'T', 'O', 'N', 'E', 'R', 'A'], title: 'Quarry Stone' },
  { letters: ['C', 'L', 'O', 'U', 'D', 'E', 'S'], title: 'Sky Drift' },
  { letters: ['F', 'L', 'O', 'W', 'E', 'R', 'S'], title: 'Meadow Path' },
  { letters: ['G', 'L', 'A', 'C', 'I', 'E', 'R'], title: 'Alpine Ice' },
  { letters: ['M', 'A', 'R', 'K', 'E', 'T', 'S'], title: 'Bazaar' },
  { letters: ['S', 'P', 'R', 'I', 'N', 'T', 'E'], title: 'Track Meet' },
  { letters: ['B', 'L', 'A', 'N', 'K', 'E', 'T'], title: 'Campfire' },
  { letters: ['C', 'H', 'A', 'P', 'T', 'E', 'R'], title: 'Library Wing' },
  { letters: ['P', 'L', 'A', 'S', 'T', 'I', 'C'], title: 'Workshop Lab' },
  { letters: ['S', 'T', 'R', 'E', 'A', 'M', 'D'], title: 'River Valley' },
  { letters: ['T', 'H', 'U', 'N', 'D', 'E', 'R'], title: 'Storm Front' },
  { letters: ['W', 'H', 'I', 'S', 'P', 'E', 'R'], title: 'Quiet Echo' },
  { letters: ['C', 'A', 'P', 'T', 'U', 'R', 'E'], title: 'Snapshot' },
];

const ALL_BEE_DICT: string[] = Array.from(
  new Set([
    ...EXTRA_HIVE_WORDS,
    ...SPELL_BEE_PUZZLES.flatMap((p) => p.words),
  ])
);

export function getSpellBeePuzzleForLevel(rawLevel: number): SpellBeePuzzle {
  const level = Math.max(1, Math.floor(rawLevel));
  if (level <= SPELL_BEE_PUZZLES.length) {
    return SPELL_BEE_PUZZLES[level - 1];
  }

  // Deterministic infinite procedural hive generator using dictionary words
  const offset = level - SPELL_BEE_PUZZLES.length - 1;
  const seed = PROCEDURAL_HIVE_SEEDS[offset % PROCEDURAL_HIVE_SEEDS.length];
  const baseCenterIdx = Math.floor(offset / PROCEDURAL_HIVE_SEEDS.length) % 7;
  const allowed = new Set(seed.letters);

  let chosenCenter = seed.letters[baseCenterIdx];
  let chosenOuter = seed.letters.filter((_, i) => i !== baseCenterIdx);
  let chosenWords: string[] = [];

  for (let attempt = 0; attempt < 7; attempt++) {
    const idx = (baseCenterIdx + attempt) % 7;
    const candidateCenter = seed.letters[idx];
    const candidateWords = ALL_BEE_DICT.filter(
      (w) =>
        w.length >= 4 &&
        w.includes(candidateCenter) &&
        w.split('').every((ch) => allowed.has(ch))
    );
    if (candidateWords.length > chosenWords.length) {
      chosenCenter = candidateCenter;
      chosenOuter = seed.letters.filter((_, i) => i !== idx);
      chosenWords = candidateWords;
    }
    if (candidateWords.length >= 8) {
      break;
    }
  }

  return {
    id: `lv-${level}`,
    title: `${seed.title} · Lv ${level}`,
    center: chosenCenter,
    outer: chosenOuter,
    words: chosenWords,
  };
}

export type SpellBeeValidation =
  | { valid: true; points: number; isPangram: boolean; word: string }
  | { valid: false; reason: string };

export function isPangram(word: string, puzzle: SpellBeePuzzle): boolean {
  const upper = word.toUpperCase();
  const all = [puzzle.center, ...puzzle.outer];
  return all.every((ch) => upper.includes(ch));
}

export function scoreSpellBeeWord(word: string, puzzle: SpellBeePuzzle): number {
  const len = word.length;
  const base = len === 4 ? 1 : len;
  return base + (isPangram(word, puzzle) ? 7 : 0);
}

export function validateSpellBeeWord(
  rawWord: string,
  puzzle: SpellBeePuzzle,
  alreadyFound: string[]
): SpellBeeValidation {
  const word = rawWord.trim().toUpperCase();
  if (word.length < 4) {
    return { valid: false, reason: 'Too short (minimum 4 letters)' };
  }
  const allowed = new Set([puzzle.center, ...puzzle.outer]);
  for (const ch of word) {
    if (!allowed.has(ch)) {
      return { valid: false, reason: `Letter "${ch}" is not in this hive` };
    }
  }
  if (!word.includes(puzzle.center)) {
    return { valid: false, reason: `Must include center letter "${puzzle.center}"` };
  }
  if (alreadyFound.includes(word)) {
    return { valid: false, reason: 'Already found!' };
  }
  if (!puzzle.words.includes(word)) {
    return { valid: false, reason: 'Not in puzzle word list' };
  }

  return {
    valid: true,
    word,
    isPangram: isPangram(word, puzzle),
    points: scoreSpellBeeWord(word, puzzle),
  };
}

export function getSpellBeeMaxScore(puzzle: SpellBeePuzzle): number {
  return puzzle.words.reduce((sum, w) => sum + scoreSpellBeeWord(w, puzzle), 0);
}

export function getSpellBeeRank(score: number, maxScore: number): string {
  if (maxScore <= 0) return 'Beginner';
  const ratio = score / maxScore;
  if (ratio >= 0.7) return 'Genius';
  if (ratio >= 0.5) return 'Amazing';
  if (ratio >= 0.35) return 'Great';
  if (ratio >= 0.2) return 'Solid';
  if (ratio >= 0.08) return 'Good';
  return 'Beginner';
}
