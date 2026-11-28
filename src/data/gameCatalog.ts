import type { GameDefinition } from '../types/game';

export const HUB_HERO_IMAGE = '/src/assets/images/hub_hero_arcade_1795843701866.jpg';

export const GAME_CATALOG: GameDefinition[] = [
  {
    id: 'cricket',
    title: 'Cricket Blitz 3D',
    category: 'arcade',
    categoryLabel: 'Sports & Arcade',
    genreMeta: '3D IPL Sports · 200 Levels',
    shortDesc: 'Draft real IPL players in the 3D Auction Room and smash sixes across 200 stadium levels.',
    controlsHint: 'A / S / D, Shot Buttons, or Tap Pitch · Esc Pause',
    accentColor: '#E54826',
    maxLevels: 200,
    imagePath: '/src/assets/images/game_cricket_art_1795843702839.jpg',
    howToPlay: {
      objective:
        'Chase the target runs before running out of balls or wickets across 200 stadium levels, or win a 3-round IPL Championship.',
      steps: [
        'Choose Quick Match (Levels 1–200), Tournament (Quarterfinal to Final), or Practice Nets.',
        'Pick your IPL franchise (GT, CSK, RCB, MI, RR, LSG, SRH, PBKS, DC, or KKR) and optionally open the 3D IPL Auction Room to bid on real players.',
        'Watch the 3D bowler run in and release the ball. Wait until the yellow timing ring on the pitch turns bright green.',
        'Time your swing (Pull, Lofted Drive, or Cover Drive) at peak contact for 4s and maximum 6s!',
      ],
      controlsDesktop: 'Press A (Pull), S or Space (Lofted Drive), D (Cover Drive), or click the shot buttons.',
      controlsMobile: 'Tap Pull Shot, Lofted Drive, or Cover Drive buttons below the 3D stadium.',
      proTip: 'Wait for the bounce — swinging right as the pitch ring flashes green yields effortless sixes.',
    },
  },
  {
    id: 'football',
    title: 'Strike Zone AMA',
    category: 'arcade',
    categoryLabel: 'Sports & Arcade',
    genreMeta: '3D Football · 200 Levels',
    shortDesc: 'Full 3D stadium football with Career, Ultimate Squad, Auctions, Transfers, Replays, Weather, and 2P Online.',
    controlsHint: 'WASD / Joystick Move · Shift Sprint · K Pass · Space/J Shoot · L Tackle',
    accentColor: '#15803D',
    maxLevels: 200,
    howToPlay: {
      objective:
        'Outscore your rival across 3D stadiums in Quick Match, Career Mode, Ultimate Squad, Tournaments, Training, or Live 2P Multiplayer.',
      steps: [
        'Choose your mode (Quick Match, Career Mode, Ultimate Squad, Tournament, Training, or Multiplayer) and select your club.',
        'Open the 3D Auction & Transfer Hub to bid on star footballers, sign transfers with earned coins, and set your Ultimate Squad lineup.',
        'Dribble up the pitch with WASD / Arrow Keys (or the virtual touch stick) and tap Pass to find open teammates.',
        'Hold or press Shoot near the box to bend shots past diving goalkeepers, and use Tackle when defending to win possession!',
      ],
      controlsDesktop:
        'WASD or Arrow Keys to dribble · Shift to Sprint · K Pass/Switch · Space or J to Shoot · L to Tackle · R Replay · Esc Pause.',
      controlsMobile:
        'Drag the left touch joystick to dribble and tap Sprint, Pass, Shoot, or Tackle buttons on the right.',
      proTip: 'Pass diagonally to pull the goalkeeper across the box, then charge a half-power curved shot into the far corner!',
    },
  },
  {
    id: 'shooting',
    title: 'Target Range 3D',
    category: 'arcade',
    categoryLabel: 'Sports & Arcade',
    genreMeta: '3D Precision · 200 Levels',
    shortDesc: 'Represent Olympic shooting teams and hit 3D range targets & flying clay discs.',
    controlsHint: 'Aim & Click/Tap to Shoot · R Reload · Esc Pause',
    accentColor: '#E54826',
    maxLevels: 200,
    imagePath: '/src/assets/images/game_shooting_art_1795843703376.jpg',
    howToPlay: {
      objective:
        'Beat the target score within 45 seconds by hitting sliding bullseyes, pop-up plates, and airborne orange clay discs.',
      steps: [
        'Select Quick Match, Tournament, or Practice mode, then choose your national shooting squad and pro shooter.',
        'Aim directly at 3D range targets and flying clay discs before they vanish.',
        'Hit consecutive targets without missing to stack your Combo Multiplier up to 4x.',
        'Keep an eye on your 8-round magazine and reload promptly when empty.',
      ],
      controlsDesktop: 'Move mouse over 3D targets and Left-Click to fire. Press R to reload anytime.',
      controlsMobile: 'Tap directly on 3D targets and clay discs to shoot; tap Reload Magazine when empty.',
      proTip: 'Orange clay discs and dead-center yellow bullseyes award double points when paired with a 3x+ streak.',
    },
  },
  {
    id: 'darts',
    title: 'Dart Target 3D',
    category: 'arcade',
    categoryLabel: 'Sports & Arcade',
    genreMeta: '3D Precision · 200 Levels',
    shortDesc: 'Step to the 3D oche with pro darts stars, nail triple-20s, and win 3-round tournaments.',
    controlsHint: 'Aim & Click/Tap or Space to Throw · Esc Pause',
    accentColor: '#15803D',
    maxLevels: 200,
    howToPlay: {
      objective:
        'Reach or surpass the level target score with your allotted darts across 200 championship stages or 3-round Cups.',
      steps: [
        'Pick Quick Match, Tournament, or Practice and choose your country squad and pro player.',
        'Watch the swaying yellow crosshair over the regulation 3D dartboard.',
        'Line up high-value beds: Triple 20 (60 pts, inner red/green ring at top) or Bullseye (50 pts, center red).',
        'Release your throw cleanly when the swaying reticle passes over your target.',
      ],
      controlsDesktop: 'Move pointer (or use WASD / Arrow Keys) to aim, then Click or press Space to throw.',
      controlsMobile: 'Touch and drag over the 3D dartboard or tap the Throw Dart button to release.',
      proTip: 'Triple 20 at the top 12-o’clock slice pays 60 points—even higher than the 50-point Bullseye!',
    },
  },
  {
    id: 'badminton',
    title: 'Shuttle Smash 3D',
    category: 'arcade',
    categoryLabel: 'Sports & Arcade',
    genreMeta: '3D Racquet · 200 Levels',
    shortDesc: 'Play as BWF pros in a 3D indoor arena across Quick Match, Practice, and Tournament modes.',
    controlsHint: 'A / D Move · W Jump · J Clear · K Drop · Space Smash',
    accentColor: '#15803D',
    maxLevels: 200,
    imagePath: '/src/assets/images/game_badminton_art_1795843703642.jpg',
    howToPlay: {
      objective:
        'Outscore your court rival by landing the shuttlecock on their side of the 3D net across 200 levels or a 3-round Cup.',
      steps: [
        'Pick your BWF national team and pro player, then serve by pressing any shot button.',
        'Move left and right on your half of the court to track incoming returns.',
        'Use Clear (high deep arc) to push rivals back, Drop (soft near the net) to catch them deep, or Jump + Smash for steep winners.',
        'First player to reach the target set points wins the match.',
      ],
      controlsDesktop: 'A / D or Left / Right to move · W or Up to Jump · J Clear · K Drop · Space Smash.',
      controlsMobile: 'Tap on your court side to move your player, and tap Jump, Clear, Drop, or Smash buttons.',
      proTip: 'Jump with W right as a high shuttle approaches and press Space for an unreturnable downward smash!',
    },
  },
  {
    id: 'hoops',
    title: 'Hoops Arc 3D',
    category: 'arcade',
    categoryLabel: 'Sports & Arcade',
    genreMeta: '3D Basketball · 200 Levels',
    shortDesc: 'Drain 3D hardwood jumpers with pro basketball stars across 200 moving-rim levels.',
    controlsHint: 'Drag from Ball or Adjust Angle & Power · Space Shoot',
    accentColor: '#EA580C',
    maxLevels: 200,
    howToPlay: {
      objective:
        'Beat the target point total before the 60-second shot clock runs out—even as the hoop moves on higher levels.',
      steps: [
        'Pick Quick Match, Tournament, or Practice and select your basketball team and star shooter.',
        'Use the yellow dotted 3D trajectory arc to preview your shot path toward the orange rim.',
        'Adjust Arc Angle and Shot Power until the arc drops cleanly into the hoop (or banks off the glass).',
        'Chain consecutive makes for a hot Streak bonus (+1 extra point per make from 3+ in a row).',
      ],
      controlsDesktop: 'W/S or Up/Down for Angle · A/D or Left/Right for Power · Space or Shoot button to release.',
      controlsMobile: 'Slide the Arc Angle & Shot Power controls, then tap the Shoot button.',
      proTip: 'Clean swishes without touching the rim or backboard score 3 points instead of 2!',
    },
  },
  {
    id: 'memory',
    title: 'Memory Match',
    category: 'educational',
    categoryLabel: 'Educational',
    genreMeta: 'Recall · Infinite Levels',
    shortDesc: 'Flip illustrated emblem cards and advance through endless themed memory boards.',
    controlsHint: 'Click or Tap Cards to Flip · Esc Pause',
    accentColor: '#2563EB',
    maxLevels: null,
    howToPlay: {
      objective:
        'Match every identical pair of illustrated emblem cards in as few moves and seconds as possible across infinite levels.',
      steps: [
        'Click or tap any face-down card to reveal its hidden emblem.',
        'Flip a second card to try to match the first symbol.',
        'If they match, both stay face-up and build your match streak; if not, remember their spots before they flip back.',
        'Clear all pairs on the board to unlock the next infinite level.',
      ],
      controlsDesktop: 'Click any card tile to flip it.',
      controlsMobile: 'Tap any card tile directly with your finger.',
      proTip: 'Work systematically row by row early on so you never waste moves re-checking the same corner.',
    },
  },
  {
    id: 'maths',
    title: 'Math Sprint',
    category: 'educational',
    categoryLabel: 'Educational',
    genreMeta: 'Arithmetic · Infinite Levels',
    shortDesc: 'Solve rapid-fire equations that scale smoothly across endless mental math levels.',
    controlsHint: 'Type Answer + Enter or Use Keypad · Esc Pause',
    accentColor: '#2563EB',
    maxLevels: null,
    howToPlay: {
      objective:
        'Solve the required number of arithmetic equations before the sprint clock ends to advance across endless difficulty tiers.',
      steps: [
        'Read the equation at the top (addition, subtraction, multiplication, or division).',
        'Enter the missing number using your keyboard or the on-screen number pad.',
        'Submit your answer to score points and raise your Streak multiplier.',
        'Reach the target number of correct answers before time expires to clear the level.',
      ],
      controlsDesktop: 'Type digits (and - for negatives) and press Enter to submit; Backspace deletes.',
      controlsMobile: 'Tap the built-in numeric keypad buttons and tap Enter (=) to submit.',
      proTip: 'Accuracy beats mashing—keeping an unbroken streak multiplies points earned per equation!',
    },
  },
  {
    id: 'spellbee',
    title: 'Spell Bee',
    category: 'educational',
    categoryLabel: 'Educational',
    genreMeta: 'Vocabulary · Infinite Levels',
    shortDesc: 'Craft 4+ letter words from 7 hive letters across endless honeycomb puzzles.',
    controlsHint: 'Click Hex Tiles or Type A–Z · Enter Submit · Space Shuffle',
    accentColor: '#D97706',
    maxLevels: null,
    howToPlay: {
      objective:
        'Build valid 4+ letter English words using only the 7 honeycomb letters while always including the center gold letter.',
      steps: [
        'Form words of at least 4 letters using the 7 hive tiles (letters may be repeated).',
        'Every word MUST include the highlighted center letter at least once.',
        'Submit words to climb ranks from Beginner up to Genius.',
        'Spot the Pangram—a word that uses all 7 letters—for a +7 bonus and instant level clear!',
      ],
      controlsDesktop: 'Type letters A–Z + Enter to submit · Backspace to delete · Space to shuffle outer tiles.',
      controlsMobile: 'Tap the hexagon letter tiles, then tap Enter to submit or Shuffle to rearrange.',
      proTip: 'Look for common prefixes and suffixes (-ING, -ED, -ER, RE-) around the center letter to uncover rapid points.',
    },
  },
  {
    id: 'wordle',
    title: 'Wordle Quest',
    category: 'educational',
    categoryLabel: 'Educational',
    genreMeta: 'Deduction · Infinite Levels',
    shortDesc: 'Deduce hidden 5-letter words in six attempts across endless puzzle levels.',
    controlsHint: 'Type A–Z or Click Keyboard · Enter Submit · Backspace Erase',
    accentColor: '#15803D',
    maxLevels: null,
    howToPlay: {
      objective:
        'Guess the secret 5-letter word in 6 attempts or fewer using color-coded letter feedback across infinite levels.',
      steps: [
        'Type any valid 5-letter English word and press Enter to submit your guess.',
        'Green tile = letter is in the word and in the exact right spot.',
        'Amber/Yellow tile = letter is in the word, but in a different spot.',
        'Gray tile = letter is not in the hidden word at all. Use Hint if you get stuck!',
      ],
      controlsDesktop: 'Type A–Z on your keyboard, Enter to submit, Backspace to erase.',
      controlsMobile: 'Tap letters on the on-screen QWERTY keyboard and tap ENTER to submit.',
      proTip: 'Start with vowel-rich words packed with common consonants (like CRANE, SLATE, or AUDIO) to narrow possibilities fast.',
    },
  },
];

export function getGameById(id: string): GameDefinition {
  return GAME_CATALOG.find((g) => g.id === id) ?? GAME_CATALOG[0];
}
