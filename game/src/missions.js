// Aurora Rescue — mission definitions. Three routes, three weathers, one medic.
// Each mission: supply pads to serve by parachute drop, floating pickups,
// hazards, then a water landing strip. Distances are metres along the route.
export const MISSIONS = [
  {
    id: 'dawn', name: '1 · Dawn Archipelago', short: 'DAWN ARCHIPELAGO',
    brief: 'Fishing villages need medicine before the tide turns.',
    length: 5200, cargo: 8, wind: 2.5, gust: 1.5, fuel: 100, par: 155,
    sky: ['#2b4a7a', '#7fb2d9', '#ffd9a0'], sea: ['#1d6f8e', '#0d3d5c'], sun: '#fff3c4',
    sunPos: [0.78, 0.30], fog: 'rgba(255,217,160,0.16)', night: 0, storm: 0, aurora: 0,
    pads: [ [900,-18],[1500,14],[2150,-28],[2850,22],[3500,-8],[4200,26] ],
    pickups: [ [1200,0,46,'fuel'], [2500,-12,58,'medkit'], [3850,10,50,'fuel'] ],
    hazards: [ [1800,-34,34,'rock'], [3150,36,40,'rock'], [4550,-30,36,'rock'] ],
  },
  {
    id: 'storm', name: '2 · Storm Channel', short: 'STORM CHANNEL',
    brief: 'A squall line sits on the channel. Gusts shove pods — aim upwind.',
    length: 6200, cargo: 10, wind: -6, gust: 5, fuel: 100, par: 140,
    sky: ['#1c2733', '#3d5468', '#8fa5ad'], sea: ['#14424f', '#081e2c'], sun: '#cfd8dc',
    sunPos: [0.20, 0.22], fog: 'rgba(160,180,190,0.20)', night: 0.25, storm: 1, aurora: 0,
    pads: [ [850,20],[1450,-24],[2100,30],[2750,-14],[3400,18],[4100,-30],[4800,12],[5450,-18] ],
    pickups: [ [1150,6,52,'medkit'], [2400,0,64,'fuel'], [3750,-8,48,'medkit'], [5100,4,56,'fuel'] ],
    hazards: [ [1200,-10,70,'storm'], [1800,26,44,'rock'], [2450,-26,74,'storm'],
               [3100,8,78,'storm'], [3750,34,46,'rock'], [4450,-6,80,'storm'], [5150,24,72,'storm'] ],
  },
  {
    id: 'aurora', name: '3 · Aurora Night Rescue', short: 'AURORA NIGHT RESCUE',
    brief: 'A dark, cold research camp under the aurora. Then land on the lit strip.',
    length: 6800, cargo: 10, wind: 4, gust: 3, fuel: 100, par: 155,
    sky: ['#050b26', '#12275e', '#274b7a'], sea: ['#0a2e4a', '#04182e'], sun: '#eef4ff',
    sunPos: [0.84, 0.18], fog: 'rgba(90,200,180,0.10)', night: 1, storm: 0, aurora: 1,
    pads: [ [900,-22],[1600,16],[2300,-30],[3000,24],[3700,-12],[4400,28],[5100,-20],[5800,10] ],
    pickups: [ [1250,0,54,'fuel'], [2650,-6,62,'medkit'], [4050,8,50,'fuel'], [5450,-2,58,'medkit'] ],
    hazards: [ [1950,30,48,'rock'], [3350,-34,52,'rock'], [4750,32,50,'rock'], [6100,-28,44,'rock'] ],
  },
];
export const LANDING = { lead: 650, width: 16 }; // strip starts length-lead, half-width in metres
export function gradeFor(score, served, total) {
  const frac = total ? served / total : 0;
  if (frac >= 1 && score >= 3400) return 'S';
  if (frac >= 0.85 && score >= 2600) return 'A';
  if (frac >= 0.6 && score >= 1700) return 'B';
  if (frac >= 0.35) return 'C';
  return 'D';
}
