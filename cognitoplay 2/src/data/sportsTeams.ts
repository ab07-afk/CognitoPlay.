import type { PlayerProfile, PlayerRole, SportId, TeamInfo } from '../types/game';

interface RawPlayer {
  id: string;
  name: string;
  role: PlayerRole;
  nationality: string;
  skinTone: string;
  hairColor: string;
  rating: number;
  basePriceCr: number;
  handedness?: 'right' | 'left';
}

function makePlayers(teamId: string, raw: RawPlayer[]): PlayerProfile[] {
  return raw.map((p) => {
    const norm = (p.rating - 80) / 20; // 0..1
    return {
      id: p.id,
      name: p.name,
      teamId,
      role: p.role,
      nationality: p.nationality,
      skinTone: p.skinTone,
      hairColor: p.hairColor,
      rating: p.rating,
      powerStat: Number((0.94 + norm * 0.16).toFixed(2)),
      precisionStat: Number((0.94 + norm * 0.16).toFixed(2)),
      basePriceCr: p.basePriceCr,
      handedness: p.handedness ?? 'right',
    };
  });
}

// ---------------------------------------------------------------------------
// 1. CRICKET — 10 Real IPL Teams & Players
// ---------------------------------------------------------------------------
export const IPL_TEAMS: TeamInfo[] = [
  {
    id: 'gt',
    sport: 'cricket',
    name: 'Gujarat Titans',
    shortName: 'GT',
    cityOrCountry: 'Ahmedabad',
    primaryColor: '#1B2133',
    secondaryColor: '#B89550',
    accentColor: '#38BDF8',
    captainId: 'gt_gill',
    players: makePlayers('gt', [
      { id: 'gt_gill', name: 'Shubman Gill', role: 'Batter', nationality: 'IND', skinTone: '#D49B72', hairColor: '#1C1917', rating: 95, basePriceCr: 2.0 },
      { id: 'gt_rashid', name: 'Rashid Khan', role: 'Bowler', nationality: 'AFG', skinTone: '#C88E65', hairColor: '#1C1917', rating: 96, basePriceCr: 2.0 },
      { id: 'gt_buttler', name: 'Jos Buttler', role: 'Wicketkeeper', nationality: 'ENG', skinTone: '#F1C2A0', hairColor: '#5C3A21', rating: 94, basePriceCr: 2.0 },
      { id: 'gt_sai', name: 'Sai Sudharsan', role: 'Batter', nationality: 'IND', skinTone: '#B87B54', hairColor: '#1C1917', rating: 90, basePriceCr: 1.5, handedness: 'left' },
      { id: 'gt_rabada', name: 'Kagiso Rabada', role: 'Bowler', nationality: 'RSA', skinTone: '#6E4229', hairColor: '#171717', rating: 92, basePriceCr: 2.0 },
      { id: 'gt_siraj', name: 'Mohammed Siraj', role: 'Bowler', nationality: 'IND', skinTone: '#B47952', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5 },
    ]),
  },
  {
    id: 'csk',
    sport: 'cricket',
    name: 'Chennai Super Kings',
    shortName: 'CSK',
    cityOrCountry: 'Chennai',
    primaryColor: '#FACC15',
    secondaryColor: '#1D4ED8',
    accentColor: '#F59E0B',
    captainId: 'csk_ruturaj',
    players: makePlayers('csk', [
      { id: 'csk_dhoni', name: 'MS Dhoni', role: 'Wicketkeeper', nationality: 'IND', skinTone: '#C58B63', hairColor: '#27272A', rating: 95, basePriceCr: 2.0 },
      { id: 'csk_ruturaj', name: 'Ruturaj Gaikwad', role: 'Batter', nationality: 'IND', skinTone: '#C68C64', hairColor: '#1C1917', rating: 92, basePriceCr: 2.0 },
      { id: 'csk_jadeja', name: 'Ravindra Jadeja', role: 'All-Rounder', nationality: 'IND', skinTone: '#BA7E57', hairColor: '#1C1917', rating: 93, basePriceCr: 2.0, handedness: 'left' },
      { id: 'csk_dube', name: 'Shivam Dube', role: 'All-Rounder', nationality: 'IND', skinTone: '#D19A72', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5, handedness: 'left' },
      { id: 'csk_pathirana', name: 'Matheesha Pathirana', role: 'Bowler', nationality: 'SL', skinTone: '#9C6240', hairColor: '#18181B', rating: 90, basePriceCr: 1.5 },
      { id: 'csk_noor', name: 'Noor Ahmad', role: 'Bowler', nationality: 'AFG', skinTone: '#D49E79', hairColor: '#1C1917', rating: 88, basePriceCr: 1.0, handedness: 'left' },
    ]),
  },
  {
    id: 'rcb',
    sport: 'cricket',
    name: 'Royal Challengers Bengaluru',
    shortName: 'RCB',
    cityOrCountry: 'Bengaluru',
    primaryColor: '#B91C1C',
    secondaryColor: '#17171A',
    accentColor: '#F59E0B',
    captainId: 'rcb_patidar',
    players: makePlayers('rcb', [
      { id: 'rcb_kohli', name: 'Virat Kohli', role: 'Batter', nationality: 'IND', skinTone: '#D69F78', hairColor: '#1C1917', rating: 98, basePriceCr: 2.0 },
      { id: 'rcb_patidar', name: 'Rajat Patidar', role: 'Batter', nationality: 'IND', skinTone: '#C88D66', hairColor: '#1C1917', rating: 90, basePriceCr: 1.5 },
      { id: 'rcb_salt', name: 'Phil Salt', role: 'Wicketkeeper', nationality: 'ENG', skinTone: '#F2C5A5', hairColor: '#7C4D2B', rating: 91, basePriceCr: 2.0 },
      { id: 'rcb_hazlewood', name: 'Josh Hazlewood', role: 'Bowler', nationality: 'AUS', skinTone: '#F0C0A0', hairColor: '#6B4423', rating: 93, basePriceCr: 2.0 },
      { id: 'rcb_bhuvi', name: 'Bhuvneshwar Kumar', role: 'Bowler', nationality: 'IND', skinTone: '#CE9670', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5 },
      { id: 'rcb_livingstone', name: 'Liam Livingstone', role: 'All-Rounder', nationality: 'ENG', skinTone: '#F4C9AA', hairColor: '#8B5A2B', rating: 90, basePriceCr: 1.5 },
    ]),
  },
  {
    id: 'mi',
    sport: 'cricket',
    name: 'Mumbai Indians',
    shortName: 'MI',
    cityOrCountry: 'Mumbai',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F59E0B',
    accentColor: '#60A5FA',
    captainId: 'mi_hardik',
    players: makePlayers('mi', [
      { id: 'mi_rohit', name: 'Rohit Sharma', role: 'Batter', nationality: 'IND', skinTone: '#CF9770', hairColor: '#1C1917', rating: 96, basePriceCr: 2.0 },
      { id: 'mi_bumrah', name: 'Jasprit Bumrah', role: 'Bowler', nationality: 'IND', skinTone: '#CC916B', hairColor: '#1C1917', rating: 98, basePriceCr: 2.0 },
      { id: 'mi_sky', name: 'Suryakumar Yadav', role: 'Batter', nationality: 'IND', skinTone: '#BA7E57', hairColor: '#1C1917', rating: 95, basePriceCr: 2.0 },
      { id: 'mi_hardik', name: 'Hardik Pandya', role: 'All-Rounder', nationality: 'IND', skinTone: '#C48A62', hairColor: '#1C1917', rating: 94, basePriceCr: 2.0 },
      { id: 'mi_tilak', name: 'Tilak Varma', role: 'Batter', nationality: 'IND', skinTone: '#C98E67', hairColor: '#1C1917', rating: 90, basePriceCr: 1.5, handedness: 'left' },
      { id: 'mi_boult', name: 'Trent Boult', role: 'Bowler', nationality: 'NZ', skinTone: '#F1C4A4', hairColor: '#634125', rating: 92, basePriceCr: 2.0, handedness: 'left' },
    ]),
  },
  {
    id: 'rr',
    sport: 'cricket',
    name: 'Rajasthan Royals',
    shortName: 'RR',
    cityOrCountry: 'Jaipur',
    primaryColor: '#DB2777',
    secondaryColor: '#1E3A8A',
    accentColor: '#F472B6',
    captainId: 'rr_samson',
    players: makePlayers('rr', [
      { id: 'rr_samson', name: 'Sanju Samson', role: 'Wicketkeeper', nationality: 'IND', skinTone: '#A96D48', hairColor: '#18181B', rating: 93, basePriceCr: 2.0 },
      { id: 'rr_jaiswal', name: 'Yashasvi Jaiswal', role: 'Batter', nationality: 'IND', skinTone: '#CC9169', hairColor: '#1C1917', rating: 94, basePriceCr: 2.0, handedness: 'left' },
      { id: 'rr_parag', name: 'Riyan Parag', role: 'All-Rounder', nationality: 'IND', skinTone: '#D49E78', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5 },
      { id: 'rr_archer', name: 'Jofra Archer', role: 'Bowler', nationality: 'ENG', skinTone: '#6B3F26', hairColor: '#171717', rating: 92, basePriceCr: 2.0 },
      { id: 'rr_jurel', name: 'Dhruv Jurel', role: 'Wicketkeeper', nationality: 'IND', skinTone: '#D19972', hairColor: '#1C1917', rating: 88, basePriceCr: 1.5 },
      { id: 'rr_hasaranga', name: 'Wanindu Hasaranga', role: 'All-Rounder', nationality: 'SL', skinTone: '#9C6240', hairColor: '#171717', rating: 90, basePriceCr: 1.5 },
    ]),
  },
  {
    id: 'lsg',
    sport: 'cricket',
    name: 'Lucknow Super Giants',
    shortName: 'LSG',
    cityOrCountry: 'Lucknow',
    primaryColor: '#0284C7',
    secondaryColor: '#EA580C',
    accentColor: '#38BDF8',
    captainId: 'lsg_pant',
    players: makePlayers('lsg', [
      { id: 'lsg_pant', name: 'Rishabh Pant', role: 'Wicketkeeper', nationality: 'IND', skinTone: '#D59D77', hairColor: '#1C1917', rating: 95, basePriceCr: 2.0, handedness: 'left' },
      { id: 'lsg_pooran', name: 'Nicholas Pooran', role: 'Wicketkeeper', nationality: 'WI', skinTone: '#7B4A2D', hairColor: '#171717', rating: 94, basePriceCr: 2.0, handedness: 'left' },
      { id: 'lsg_mayank', name: 'Mayank Yadav', role: 'Bowler', nationality: 'IND', skinTone: '#CF966E', hairColor: '#1C1917', rating: 90, basePriceCr: 1.5 },
      { id: 'lsg_bishnoi', name: 'Ravi Bishnoi', role: 'Bowler', nationality: 'IND', skinTone: '#D29B74', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5 },
      { id: 'lsg_marsh', name: 'Mitchell Marsh', role: 'All-Rounder', nationality: 'AUS', skinTone: '#EEC09F', hairColor: '#5B391E', rating: 91, basePriceCr: 1.5 },
      { id: 'lsg_miller', name: 'David Miller', role: 'Batter', nationality: 'RSA', skinTone: '#EEC0A0', hairColor: '#4A311B', rating: 91, basePriceCr: 1.5, handedness: 'left' },
    ]),
  },
  {
    id: 'srh',
    sport: 'cricket',
    name: 'Sunrisers Hyderabad',
    shortName: 'SRH',
    cityOrCountry: 'Hyderabad',
    primaryColor: '#EA580C',
    secondaryColor: '#17171A',
    accentColor: '#FACC15',
    captainId: 'srh_cummins',
    players: makePlayers('srh', [
      { id: 'srh_cummins', name: 'Pat Cummins', role: 'Bowler', nationality: 'AUS', skinTone: '#F1C3A4', hairColor: '#4E331D', rating: 95, basePriceCr: 2.0 },
      { id: 'srh_abhishek', name: 'Abhishek Sharma', role: 'Batter', nationality: 'IND', skinTone: '#D9A27B', hairColor: '#1C1917', rating: 92, basePriceCr: 2.0, handedness: 'left' },
      { id: 'srh_head', name: 'Travis Head', role: 'Batter', nationality: 'AUS', skinTone: '#F2C6A6', hairColor: '#7C502E', rating: 95, basePriceCr: 2.0, handedness: 'left' },
      { id: 'srh_klaasen', name: 'Heinrich Klaasen', role: 'Wicketkeeper', nationality: 'RSA', skinTone: '#F0C2A0', hairColor: '#8B6239', rating: 94, basePriceCr: 2.0 },
      { id: 'srh_nitish', name: 'Nitish Kumar Reddy', role: 'All-Rounder', nationality: 'IND', skinTone: '#BA7F59', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5 },
      { id: 'srh_shami', name: 'Mohammed Shami', role: 'Bowler', nationality: 'IND', skinTone: '#C48A62', hairColor: '#1C1917', rating: 92, basePriceCr: 2.0 },
    ]),
  },
  {
    id: 'pbks',
    sport: 'cricket',
    name: 'Punjab Kings',
    shortName: 'PBKS',
    cityOrCountry: 'Mullanpur',
    primaryColor: '#DC2626',
    secondaryColor: '#CBD5E1',
    accentColor: '#F59E0B',
    captainId: 'pbks_iyer',
    players: makePlayers('pbks', [
      { id: 'pbks_iyer', name: 'Shreyas Iyer', role: 'Batter', nationality: 'IND', skinTone: '#C98E67', hairColor: '#1C1917', rating: 94, basePriceCr: 2.0 },
      { id: 'pbks_arshdeep', name: 'Arshdeep Singh', role: 'Bowler', nationality: 'IND', skinTone: '#D6A07A', hairColor: '#1C1917', rating: 93, basePriceCr: 2.0, handedness: 'left' },
      { id: 'pbks_stoinis', name: 'Marcus Stoinis', role: 'All-Rounder', nationality: 'AUS', skinTone: '#E8B692', hairColor: '#3B2818', rating: 90, basePriceCr: 1.5 },
      { id: 'pbks_maxwell', name: 'Glenn Maxwell', role: 'All-Rounder', nationality: 'AUS', skinTone: '#F2C5A5', hairColor: '#664021', rating: 91, basePriceCr: 1.5 },
      { id: 'pbks_chahal', name: 'Yuzvendra Chahal', role: 'Bowler', nationality: 'IND', skinTone: '#D29A73', hairColor: '#1C1917', rating: 91, basePriceCr: 2.0 },
      { id: 'pbks_prabhsimran', name: 'Prabhsimran Singh', role: 'Wicketkeeper', nationality: 'IND', skinTone: '#D49E77', hairColor: '#1C1917', rating: 88, basePriceCr: 1.0 },
    ]),
  },
  {
    id: 'dc',
    sport: 'cricket',
    name: 'Delhi Capitals',
    shortName: 'DC',
    cityOrCountry: 'New Delhi',
    primaryColor: '#2563EB',
    secondaryColor: '#DC2626',
    accentColor: '#93C5FD',
    captainId: 'dc_axar',
    players: makePlayers('dc', [
      { id: 'dc_rahul', name: 'KL Rahul', role: 'Wicketkeeper', nationality: 'IND', skinTone: '#CB9068', hairColor: '#1C1917', rating: 94, basePriceCr: 2.0 },
      { id: 'dc_axar', name: 'Axar Patel', role: 'All-Rounder', nationality: 'IND', skinTone: '#C2875F', hairColor: '#1C1917', rating: 92, basePriceCr: 2.0, handedness: 'left' },
      { id: 'dc_kuldeep', name: 'Kuldeep Yadav', role: 'Bowler', nationality: 'IND', skinTone: '#CC926B', hairColor: '#1C1917', rating: 92, basePriceCr: 2.0, handedness: 'left' },
      { id: 'dc_starc', name: 'Mitchell Starc', role: 'Bowler', nationality: 'AUS', skinTone: '#F1C3A4', hairColor: '#5B3D24', rating: 94, basePriceCr: 2.0, handedness: 'left' },
      { id: 'dc_stubbs', name: 'Tristan Stubbs', role: 'Batter', nationality: 'RSA', skinTone: '#F0C0A0', hairColor: '#754C29', rating: 90, basePriceCr: 1.5 },
      { id: 'dc_faf', name: 'Faf du Plessis', role: 'Batter', nationality: 'RSA', skinTone: '#EBB998', hairColor: '#4E3521', rating: 90, basePriceCr: 1.5 },
    ]),
  },
  {
    id: 'kkr',
    sport: 'cricket',
    name: 'Kolkata Knight Riders',
    shortName: 'KKR',
    cityOrCountry: 'Kolkata',
    primaryColor: '#4C1D95',
    secondaryColor: '#FACC15',
    accentColor: '#A78BFA',
    captainId: 'kkr_rahane',
    players: makePlayers('kkr', [
      { id: 'kkr_narine', name: 'Sunil Narine', role: 'All-Rounder', nationality: 'WI', skinTone: '#7D4C30', hairColor: '#171717', rating: 95, basePriceCr: 2.0, handedness: 'left' },
      { id: 'kkr_russell', name: 'Andre Russell', role: 'All-Rounder', nationality: 'WI', skinTone: '#6E4028', hairColor: '#171717', rating: 94, basePriceCr: 2.0 },
      { id: 'kkr_rinku', name: 'Rinku Singh', role: 'Batter', nationality: 'IND', skinTone: '#C48A62', hairColor: '#1C1917', rating: 91, basePriceCr: 1.5, handedness: 'left' },
      { id: 'kkr_varun', name: 'Varun Chakaravarthy', role: 'Bowler', nationality: 'IND', skinTone: '#A86D49', hairColor: '#1C1917', rating: 92, basePriceCr: 2.0 },
      { id: 'kkr_rahane', name: 'Ajinkya Rahane', role: 'Batter', nationality: 'IND', skinTone: '#CB926B', hairColor: '#1C1917', rating: 89, basePriceCr: 1.5 },
      { id: 'kkr_venkatesh', name: 'Venkatesh Iyer', role: 'All-Rounder', nationality: 'IND', skinTone: '#B87C56', hairColor: '#1C1917', rating: 90, basePriceCr: 1.5, handedness: 'left' },
    ]),
  },
];

// ---------------------------------------------------------------------------
// 2. TARGET RANGE (SHOOTING) — Real National Shooting Squads & Pros
// ---------------------------------------------------------------------------
export const SHOOTING_TEAMS: TeamInfo[] = [
  {
    id: 'shoot_ind',
    sport: 'shooting',
    name: 'Team India Marksmen',
    shortName: 'IND',
    cityOrCountry: 'India',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F97316',
    accentColor: '#15803D',
    captainId: 'shoot_manu',
    players: makePlayers('shoot_ind', [
      { id: 'shoot_manu', name: 'Manu Bhaker', role: 'Pistol Pro', nationality: 'IND', skinTone: '#D49E78', hairColor: '#1C1917', rating: 97, basePriceCr: 2 },
      { id: 'shoot_sarabjot', name: 'Sarabjot Singh', role: 'Pistol Pro', nationality: 'IND', skinTone: '#D09972', hairColor: '#1C1917', rating: 93, basePriceCr: 2 },
      { id: 'shoot_swapnil', name: 'Swapnil Kusale', role: 'Rifle Pro', nationality: 'IND', skinTone: '#C48A62', hairColor: '#1C1917', rating: 94, basePriceCr: 2 },
    ]),
  },
  {
    id: 'shoot_usa',
    sport: 'shooting',
    name: 'USA Shooting Elite',
    shortName: 'USA',
    cityOrCountry: 'United States',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    accentColor: '#F8FAFC',
    captainId: 'shoot_hancock',
    players: makePlayers('shoot_usa', [
      { id: 'shoot_hancock', name: 'Vincent Hancock', role: 'Skeet Pro', nationality: 'USA', skinTone: '#ECC0A0', hairColor: '#5B3D24', rating: 97, basePriceCr: 2 },
      { id: 'shoot_maddalena', name: 'Sagen Maddalena', role: 'Rifle Pro', nationality: 'USA', skinTone: '#F1C5A5', hairColor: '#4A311B', rating: 94, basePriceCr: 2 },
    ]),
  },
  {
    id: 'shoot_kor',
    sport: 'shooting',
    name: 'Korea Sharp Squad',
    shortName: 'KOR',
    cityOrCountry: 'South Korea',
    primaryColor: '#0F172A',
    secondaryColor: '#E11D48',
    accentColor: '#38BDF8',
    captainId: 'shoot_oh',
    players: makePlayers('shoot_kor', [
      { id: 'shoot_oh', name: 'Oh Ye-jin', role: 'Pistol Pro', nationality: 'KOR', skinTone: '#F0C7AA', hairColor: '#18181B', rating: 96, basePriceCr: 2 },
      { id: 'shoot_jin', name: 'Jin Jong-oh', role: 'Pistol Pro', nationality: 'KOR', skinTone: '#E8BC9E', hairColor: '#18181B', rating: 96, basePriceCr: 2 },
    ]),
  },
  {
    id: 'shoot_chn',
    sport: 'shooting',
    name: 'China Precision Team',
    shortName: 'CHN',
    cityOrCountry: 'China',
    primaryColor: '#B91C1C',
    secondaryColor: '#FACC15',
    accentColor: '#FDE047',
    captainId: 'shoot_sheng',
    players: makePlayers('shoot_chn', [
      { id: 'shoot_sheng', name: 'Sheng Lihao', role: 'Rifle Pro', nationality: 'CHN', skinTone: '#EFC6A8', hairColor: '#18181B', rating: 97, basePriceCr: 2 },
      { id: 'shoot_huang', name: 'Huang Yuting', role: 'Rifle Pro', nationality: 'CHN', skinTone: '#F3CCB0', hairColor: '#18181B', rating: 95, basePriceCr: 2 },
    ]),
  },
  {
    id: 'shoot_ger',
    sport: 'shooting',
    name: 'Germany Olympic Club',
    shortName: 'GER',
    cityOrCountry: 'Germany',
    primaryColor: '#17171A',
    secondaryColor: '#F59E0B',
    accentColor: '#DC2626',
    captainId: 'shoot_reitz',
    players: makePlayers('shoot_ger', [
      { id: 'shoot_reitz', name: 'Christian Reitz', role: 'Pistol Pro', nationality: 'GER', skinTone: '#F0C4A4', hairColor: '#5B3E22', rating: 94, basePriceCr: 2 },
      { id: 'shoot_vennekamp', name: 'Doreen Vennekamp', role: 'Pistol Pro', nationality: 'GER', skinTone: '#F4CAB0', hairColor: '#754C29', rating: 92, basePriceCr: 2 },
    ]),
  },
];

// ---------------------------------------------------------------------------
// 3. DART TARGET PRO — Real PDC / World Cup Darts Teams & Players
// ---------------------------------------------------------------------------
export const DARTS_TEAMS: TeamInfo[] = [
  {
    id: 'darts_eng',
    sport: 'darts',
    name: 'England Arrows',
    shortName: 'ENG',
    cityOrCountry: 'England',
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    accentColor: '#1E3A8A',
    captainId: 'darts_littler',
    players: makePlayers('darts_eng', [
      { id: 'darts_littler', name: 'Luke Littler', role: 'Darts Pro', nationality: 'ENG', skinTone: '#F2C5A6', hairColor: '#4E3521', rating: 98, basePriceCr: 2 },
      { id: 'darts_humphries', name: 'Luke Humphries', role: 'Darts Pro', nationality: 'ENG', skinTone: '#F0C2A2', hairColor: '#634125', rating: 97, basePriceCr: 2 },
      { id: 'darts_cross', name: 'Rob Cross', role: 'Darts Pro', nationality: 'ENG', skinTone: '#EEC09F', hairColor: '#593A22', rating: 92, basePriceCr: 2 },
    ]),
  },
  {
    id: 'darts_ned',
    sport: 'darts',
    name: 'Netherlands Orange',
    shortName: 'NED',
    cityOrCountry: 'Netherlands',
    primaryColor: '#EA580C',
    secondaryColor: '#17171A',
    accentColor: '#FACC15',
    captainId: 'darts_mvg',
    players: makePlayers('darts_ned', [
      { id: 'darts_mvg', name: 'Michael van Gerwen', role: 'Darts Pro', nationality: 'NED', skinTone: '#F1C4A4', hairColor: '#E5C4A1', rating: 97, basePriceCr: 2 },
      { id: 'darts_rvb', name: 'Raymond van Barneveld', role: 'Darts Pro', nationality: 'NED', skinTone: '#EEC0A0', hairColor: '#9CA3AF', rating: 91, basePriceCr: 2 },
    ]),
  },
  {
    id: 'darts_wal',
    sport: 'darts',
    name: 'Wales Dragons',
    shortName: 'WAL',
    cityOrCountry: 'Wales',
    primaryColor: '#B91C1C',
    secondaryColor: '#15803D',
    accentColor: '#FDE047',
    captainId: 'darts_price',
    players: makePlayers('darts_wal', [
      { id: 'darts_price', name: 'Gerwyn Price', role: 'Darts Pro', nationality: 'WAL', skinTone: '#EBB998', hairColor: '#27272A', rating: 95, basePriceCr: 2 },
      { id: 'darts_clayton', name: 'Jonny Clayton', role: 'Darts Pro', nationality: 'WAL', skinTone: '#EEC0A0', hairColor: '#4E3521', rating: 92, basePriceCr: 2 },
    ]),
  },
  {
    id: 'darts_sco',
    sport: 'darts',
    name: 'Scotland Tartan',
    shortName: 'SCO',
    cityOrCountry: 'Scotland',
    primaryColor: '#1D4ED8',
    secondaryColor: '#0F172A',
    accentColor: '#38BDF8',
    captainId: 'darts_wright',
    players: makePlayers('darts_sco', [
      { id: 'darts_wright', name: 'Peter Wright', role: 'Darts Pro', nationality: 'SCO', skinTone: '#F0C2A2', hairColor: '#EC4899', rating: 94, basePriceCr: 2 },
      { id: 'darts_anderson', name: 'Gary Anderson', role: 'Darts Pro', nationality: 'SCO', skinTone: '#EEC0A0', hairColor: '#6B7280', rating: 93, basePriceCr: 2 },
    ]),
  },
  {
    id: 'darts_bel',
    sport: 'darts',
    name: 'Belgium Red Devils',
    shortName: 'BEL',
    cityOrCountry: 'Belgium',
    primaryColor: '#17171A',
    secondaryColor: '#FACC15',
    accentColor: '#EF4444',
    captainId: 'darts_vdb',
    players: makePlayers('darts_bel', [
      { id: 'darts_vdb', name: 'Dimitri Van den Bergh', role: 'Darts Pro', nationality: 'BEL', skinTone: '#F1C4A4', hairColor: '#593A22', rating: 92, basePriceCr: 2 },
      { id: 'darts_dedecker', name: 'Mike De Decker', role: 'Darts Pro', nationality: 'BEL', skinTone: '#EEC0A0', hairColor: '#3B2818', rating: 90, basePriceCr: 2 },
    ]),
  },
];

// ---------------------------------------------------------------------------
// 4. SHUTTLE SMASH (BADMINTON) — Real BWF National Teams & Stars
// ---------------------------------------------------------------------------
export const BADMINTON_TEAMS: TeamInfo[] = [
  {
    id: 'bad_ind',
    sport: 'badminton',
    name: 'India Shuttlers',
    shortName: 'IND',
    cityOrCountry: 'India',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F97316',
    accentColor: '#38BDF8',
    captainId: 'bad_sindhu',
    players: makePlayers('bad_ind', [
      { id: 'bad_sindhu', name: 'PV Sindhu', role: 'Singles Ace', nationality: 'IND', skinTone: '#BA7E57', hairColor: '#1C1917', rating: 96, basePriceCr: 2 },
      { id: 'bad_lakshya', name: 'Lakshya Sen', role: 'Singles Ace', nationality: 'IND', skinTone: '#D19A72', hairColor: '#1C1917', rating: 94, basePriceCr: 2 },
      { id: 'bad_prannoy', name: 'HS Prannoy', role: 'Singles Ace', nationality: 'IND', skinTone: '#B87B54', hairColor: '#1C1917', rating: 91, basePriceCr: 2 },
    ]),
  },
  {
    id: 'bad_den',
    sport: 'badminton',
    name: 'Denmark Vikings',
    shortName: 'DEN',
    cityOrCountry: 'Denmark',
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    accentColor: '#FCA5A5',
    captainId: 'bad_axelsen',
    players: makePlayers('bad_den', [
      { id: 'bad_axelsen', name: 'Viktor Axelsen', role: 'Singles Ace', nationality: 'DEN', skinTone: '#F4C9AC', hairColor: '#8B6D43', rating: 98, basePriceCr: 2 },
      { id: 'bad_antonsen', name: 'Anders Antonsen', role: 'Singles Ace', nationality: 'DEN', skinTone: '#F2C5A5', hairColor: '#6E5233', rating: 94, basePriceCr: 2 },
    ]),
  },
  {
    id: 'bad_ina',
    sport: 'badminton',
    name: 'Indonesia Garuda',
    shortName: 'INA',
    cityOrCountry: 'Indonesia',
    primaryColor: '#B91C1C',
    secondaryColor: '#F8FAFC',
    accentColor: '#F59E0B',
    captainId: 'bad_christie',
    players: makePlayers('bad_ina', [
      { id: 'bad_christie', name: 'Jonatan Christie', role: 'Singles Ace', nationality: 'INA', skinTone: '#D4A07B', hairColor: '#18181B', rating: 95, basePriceCr: 2 },
      { id: 'bad_ginting', name: 'Anthony Ginting', role: 'Singles Ace', nationality: 'INA', skinTone: '#CC946E', hairColor: '#18181B', rating: 94, basePriceCr: 2 },
    ]),
  },
  {
    id: 'bad_kor',
    sport: 'badminton',
    name: 'Korea Smash Club',
    shortName: 'KOR',
    cityOrCountry: 'South Korea',
    primaryColor: '#0F172A',
    secondaryColor: '#2563EB',
    accentColor: '#E11D48',
    captainId: 'bad_anseyoung',
    players: makePlayers('bad_kor', [
      { id: 'bad_anseyoung', name: 'An Se-young', role: 'Singles Ace', nationality: 'KOR', skinTone: '#F2CAB0', hairColor: '#18181B', rating: 98, basePriceCr: 2 },
      { id: 'bad_seo', name: 'Seo Seung-jae', role: 'Singles Ace', nationality: 'KOR', skinTone: '#ECC1A4', hairColor: '#18181B', rating: 93, basePriceCr: 2, handedness: 'left' },
    ]),
  },
  {
    id: 'bad_jpn',
    sport: 'badminton',
    name: 'Japan Birdie Stars',
    shortName: 'JPN',
    cityOrCountry: 'Japan',
    primaryColor: '#1E293B',
    secondaryColor: '#E11D48',
    accentColor: '#F43F5E',
    captainId: 'bad_akane',
    players: makePlayers('bad_jpn', [
      { id: 'bad_akane', name: 'Akane Yamaguchi', role: 'Singles Ace', nationality: 'JPN', skinTone: '#F0C6AA', hairColor: '#18181B', rating: 95, basePriceCr: 2 },
      { id: 'bad_kodai', name: 'Kodai Naraoka', role: 'Singles Ace', nationality: 'JPN', skinTone: '#EFC5A8', hairColor: '#18181B', rating: 93, basePriceCr: 2 },
    ]),
  },
];

// ---------------------------------------------------------------------------
// 5. HOOPS ARC (BASKETBALL) — Real Pro Basketball Squads & Stars
// ---------------------------------------------------------------------------
export const HOOPS_TEAMS: TeamInfo[] = [
  {
    id: 'nba_gsw',
    sport: 'hoops',
    name: 'Golden State',
    shortName: 'GSW',
    cityOrCountry: 'San Francisco',
    primaryColor: '#1D4ED8',
    secondaryColor: '#FACC15',
    accentColor: '#60A5FA',
    captainId: 'nba_curry',
    players: makePlayers('nba_gsw', [
      { id: 'nba_curry', name: 'Stephen Curry', role: 'Guard', nationality: 'USA', skinTone: '#C88D66', hairColor: '#1C1917', rating: 98, basePriceCr: 2 },
      { id: 'nba_green', name: 'Draymond Green', role: 'Forward', nationality: 'USA', skinTone: '#7B4A2D', hairColor: '#171717', rating: 89, basePriceCr: 2 },
    ]),
  },
  {
    id: 'nba_lal',
    sport: 'hoops',
    name: 'LA Lakers',
    shortName: 'LAL',
    cityOrCountry: 'Los Angeles',
    primaryColor: '#6D28D9',
    secondaryColor: '#FACC15',
    accentColor: '#A78BFA',
    captainId: 'nba_lebron',
    players: makePlayers('nba_lal', [
      { id: 'nba_lebron', name: 'LeBron James', role: 'Forward', nationality: 'USA', skinTone: '#754428', hairColor: '#171717', rating: 97, basePriceCr: 2 },
      { id: 'nba_davis', name: 'Anthony Davis', role: 'Forward', nationality: 'USA', skinTone: '#875334', hairColor: '#171717', rating: 95, basePriceCr: 2 },
    ]),
  },
  {
    id: 'nba_bos',
    sport: 'hoops',
    name: 'Boston Celtics',
    shortName: 'BOS',
    cityOrCountry: 'Boston',
    primaryColor: '#15803D',
    secondaryColor: '#FFFFFF',
    accentColor: '#4ADE80',
    captainId: 'nba_tatum',
    players: makePlayers('nba_bos', [
      { id: 'nba_tatum', name: 'Jayson Tatum', role: 'Forward', nationality: 'USA', skinTone: '#9C6240', hairColor: '#171717', rating: 96, basePriceCr: 2 },
      { id: 'nba_brown', name: 'Jaylen Brown', role: 'Guard', nationality: 'USA', skinTone: '#7D4B2E', hairColor: '#171717', rating: 94, basePriceCr: 2 },
    ]),
  },
  {
    id: 'nba_den',
    sport: 'hoops',
    name: 'Denver Nuggets',
    shortName: 'DEN',
    cityOrCountry: 'Denver',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F59E0B',
    accentColor: '#93C5FD',
    captainId: 'nba_jokic',
    players: makePlayers('nba_den', [
      { id: 'nba_jokic', name: 'Nikola Jokic', role: 'Forward', nationality: 'SRB', skinTone: '#F1C5A5', hairColor: '#4E3521', rating: 98, basePriceCr: 2 },
      { id: 'nba_murray', name: 'Jamal Murray', role: 'Guard', nationality: 'CAN', skinTone: '#B57952', hairColor: '#171717', rating: 92, basePriceCr: 2 },
    ]),
  },
  {
    id: 'nba_mil',
    sport: 'hoops',
    name: 'Milwaukee Bucks',
    shortName: 'MIL',
    cityOrCountry: 'Milwaukee',
    primaryColor: '#14532D',
    secondaryColor: '#E5E7EB',
    accentColor: '#86EFAC',
    captainId: 'nba_giannis',
    players: makePlayers('nba_mil', [
      { id: 'nba_giannis', name: 'Giannis Antetokounmpo', role: 'Forward', nationality: 'GRE', skinTone: '#6B3E25', hairColor: '#171717', rating: 97, basePriceCr: 2 },
      { id: 'nba_lillard', name: 'Damian Lillard', role: 'Guard', nationality: 'USA', skinTone: '#8C5738', hairColor: '#171717', rating: 93, basePriceCr: 2 },
    ]),
  },
];

// ---------------------------------------------------------------------------
// 6. STRIKE ZONE AMA (FOOTBALL) — Real Football Clubs & Stars
// ---------------------------------------------------------------------------
export const FOOTBALL_TEAMS: TeamInfo[] = [
  {
    id: 'fc_rma',
    sport: 'football',
    name: 'Real Madrid',
    shortName: 'RMA',
    cityOrCountry: 'Madrid',
    primaryColor: '#F8FAFC',
    secondaryColor: '#1D4ED8',
    accentColor: '#FACC15',
    captainId: 'fb_mbappe',
    players: makePlayers('fc_rma', [
      { id: 'fb_mbappe', name: 'Kylian Mbappé', role: 'Striker', nationality: 'FRA', skinTone: '#8C583A', hairColor: '#171717', rating: 97, basePriceCr: 18 },
      { id: 'fb_bellingham', name: 'Jude Bellingham', role: 'Midfielder', nationality: 'ENG', skinTone: '#B87C56', hairColor: '#171717', rating: 95, basePriceCr: 16 },
      { id: 'fb_vini', name: 'Vinícius Júnior', role: 'Striker', nationality: 'BRA', skinTone: '#7D4B2E', hairColor: '#171717', rating: 96, basePriceCr: 17 },
      { id: 'fb_valverde', name: 'Federico Valverde', role: 'Defender', nationality: 'URU', skinTone: '#ECC0A0', hairColor: '#3B2818', rating: 92, basePriceCr: 13 },
      { id: 'fb_courtois', name: 'Thibaut Courtois', role: 'Goalkeeper', nationality: 'BEL', skinTone: '#F1C5A5', hairColor: '#4E3521', rating: 93, basePriceCr: 12 },
    ]),
  },
  {
    id: 'fc_mci',
    sport: 'football',
    name: 'Manchester City',
    shortName: 'MCI',
    cityOrCountry: 'Manchester',
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#FACC15',
    captainId: 'fb_haaland',
    players: makePlayers('fc_mci', [
      { id: 'fb_haaland', name: 'Erling Haaland', role: 'Striker', nationality: 'NOR', skinTone: '#F3CAAE', hairColor: '#E5C47B', rating: 97, basePriceCr: 18, handedness: 'left' },
      { id: 'fb_kdb', name: 'Kevin De Bruyne', role: 'Midfielder', nationality: 'BEL', skinTone: '#F2C6A8', hairColor: '#D4A56A', rating: 95, basePriceCr: 15 },
      { id: 'fb_rodri', name: 'Rodri', role: 'Defender', nationality: 'ESP', skinTone: '#EBB998', hairColor: '#3B2818', rating: 96, basePriceCr: 16 },
      { id: 'fb_foden', name: 'Phil Foden', role: 'Striker', nationality: 'ENG', skinTone: '#F1C3A4', hairColor: '#4E3521', rating: 93, basePriceCr: 14, handedness: 'left' },
      { id: 'fb_ederson', name: 'Ederson', role: 'Goalkeeper', nationality: 'BRA', skinTone: '#DFAC88', hairColor: '#1C1917', rating: 91, basePriceCr: 11, handedness: 'left' },
    ]),
  },
  {
    id: 'fc_bar',
    sport: 'football',
    name: 'FC Barcelona',
    shortName: 'BAR',
    cityOrCountry: 'Barcelona',
    primaryColor: '#1E3A8A',
    secondaryColor: '#DC2626',
    accentColor: '#FACC15',
    captainId: 'fb_yamal',
    players: makePlayers('fc_bar', [
      { id: 'fb_yamal', name: 'Lamine Yamal', role: 'Striker', nationality: 'ESP', skinTone: '#C88D66', hairColor: '#171717', rating: 94, basePriceCr: 16, handedness: 'left' },
      { id: 'fb_lewandowski', name: 'Robert Lewandowski', role: 'Striker', nationality: 'POL', skinTone: '#F1C4A4', hairColor: '#3B2818', rating: 94, basePriceCr: 15 },
      { id: 'fb_pedri', name: 'Pedri', role: 'Midfielder', nationality: 'ESP', skinTone: '#E8B692', hairColor: '#27272A', rating: 93, basePriceCr: 14 },
      { id: 'fb_araujo', name: 'Ronald Araújo', role: 'Defender', nationality: 'URU', skinTone: '#B87C56', hairColor: '#171717', rating: 91, basePriceCr: 13 },
      { id: 'fb_terstegen', name: 'Marc ter Stegen', role: 'Goalkeeper', nationality: 'GER', skinTone: '#F2C5A5', hairColor: '#5B3D24', rating: 92, basePriceCr: 12 },
    ]),
  },
  {
    id: 'fc_ars',
    sport: 'football',
    name: 'Arsenal FC',
    shortName: 'ARS',
    cityOrCountry: 'London',
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    accentColor: '#FACC15',
    captainId: 'fb_saka',
    players: makePlayers('fc_ars', [
      { id: 'fb_saka', name: 'Bukayo Saka', role: 'Striker', nationality: 'ENG', skinTone: '#754428', hairColor: '#171717', rating: 94, basePriceCr: 15, handedness: 'left' },
      { id: 'fb_odegaard', name: 'Martin Ødegaard', role: 'Midfielder', nationality: 'NOR', skinTone: '#F2C6A6', hairColor: '#C49A6C', rating: 93, basePriceCr: 14, handedness: 'left' },
      { id: 'fb_rice', name: 'Declan Rice', role: 'Midfielder', nationality: 'ENG', skinTone: '#ECC0A0', hairColor: '#4A311B', rating: 92, basePriceCr: 14 },
      { id: 'fb_saliba', name: 'William Saliba', role: 'Defender', nationality: 'FRA', skinTone: '#7B4A2D', hairColor: '#171717', rating: 92, basePriceCr: 13 },
      { id: 'fb_raya', name: 'David Raya', role: 'Goalkeeper', nationality: 'ESP', skinTone: '#EBB998', hairColor: '#27272A', rating: 90, basePriceCr: 11 },
    ]),
  },
  {
    id: 'fc_liv',
    sport: 'football',
    name: 'Liverpool FC',
    shortName: 'LIV',
    cityOrCountry: 'Liverpool',
    primaryColor: '#B91C1C',
    secondaryColor: '#F8FAFC',
    accentColor: '#FACC15',
    captainId: 'fb_salah',
    players: makePlayers('fc_liv', [
      { id: 'fb_salah', name: 'Mohamed Salah', role: 'Striker', nationality: 'EGY', skinTone: '#C88D66', hairColor: '#1C1917', rating: 96, basePriceCr: 17, handedness: 'left' },
      { id: 'fb_macallister', name: 'Alexis Mac Allister', role: 'Midfielder', nationality: 'ARG', skinTone: '#ECC0A0', hairColor: '#5B3D24', rating: 91, basePriceCr: 13 },
      { id: 'fb_vandijk', name: 'Virgil van Dijk', role: 'Defender', nationality: 'NED', skinTone: '#A96D48', hairColor: '#171717', rating: 94, basePriceCr: 15 },
      { id: 'fb_trent', name: 'Trent Alexander-Arnold', role: 'Defender', nationality: 'ENG', skinTone: '#BA7F59', hairColor: '#171717', rating: 91, basePriceCr: 13 },
      { id: 'fb_alisson', name: 'Alisson Becker', role: 'Goalkeeper', nationality: 'BRA', skinTone: '#E8B692', hairColor: '#3B2818', rating: 93, basePriceCr: 12 },
    ]),
  },
  {
    id: 'fc_bay',
    sport: 'football',
    name: 'Bayern Munich',
    shortName: 'BAY',
    cityOrCountry: 'Munich',
    primaryColor: '#DC2626',
    secondaryColor: '#17171A',
    accentColor: '#F8FAFC',
    captainId: 'fb_kane',
    players: makePlayers('fc_bay', [
      { id: 'fb_kane', name: 'Harry Kane', role: 'Striker', nationality: 'ENG', skinTone: '#F1C3A4', hairColor: '#5B3D24', rating: 96, basePriceCr: 17 },
      { id: 'fb_musiala', name: 'Jamal Musiala', role: 'Midfielder', nationality: 'GER', skinTone: '#B87C56', hairColor: '#171717', rating: 94, basePriceCr: 16 },
      { id: 'fb_kimmich', name: 'Joshua Kimmich', role: 'Midfielder', nationality: 'GER', skinTone: '#F0C2A2', hairColor: '#634125', rating: 92, basePriceCr: 14 },
      { id: 'fb_davies', name: 'Alphonso Davies', role: 'Defender', nationality: 'CAN', skinTone: '#7B4A2D', hairColor: '#171717', rating: 90, basePriceCr: 13, handedness: 'left' },
      { id: 'fb_neuer', name: 'Manuel Neuer', role: 'Goalkeeper', nationality: 'GER', skinTone: '#F1C5A5', hairColor: '#4E3521', rating: 92, basePriceCr: 12 },
    ]),
  },
];

export const TEAMS_BY_SPORT: Record<SportId, TeamInfo[]> = {
  cricket: IPL_TEAMS,
  football: FOOTBALL_TEAMS,
  shooting: SHOOTING_TEAMS,
  darts: DARTS_TEAMS,
  badminton: BADMINTON_TEAMS,
  hoops: HOOPS_TEAMS,
};

export function getTeamsForSport(sport: SportId): TeamInfo[] {
  return TEAMS_BY_SPORT[sport];
}

export function getTeamById(sport: SportId, teamId: string): TeamInfo {
  const list = TEAMS_BY_SPORT[sport];
  return list.find((t) => t.id === teamId) ?? list[0];
}

export function getDefaultOpponentTeam(sport: SportId, userTeamId: string, level = 1): TeamInfo {
  const list = TEAMS_BY_SPORT[sport].filter((t) => t.id !== userTeamId);
  return list[(Math.max(1, level) - 1) % list.length] ?? TEAMS_BY_SPORT[sport][0];
}
