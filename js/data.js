// Exact Indian BUSINESS board transcribed from screenshots
export const STARTING_CASH = 1000;
export const GO_SALARY = 200;
export const JAIL_FINE = 100;
export const MAX_PLAYERS = 7;

export const COLOR_GROUPS = {
  brown:     { hex: '#b34624', light: '#e8c4b8', label: 'Brown',      tiles: [1, 3],       houseCost: 50,  css: 'brown' },
  lightblue: { hex: '#1d8be6', light: '#bde0fc', label: 'Blue',       tiles: [6, 8, 9],    houseCost: 50,  css: 'blue' },
  pink:      { hex: '#e021c2', light: '#f8c2f0', label: 'Pink',       tiles: [11, 13, 14], houseCost: 100, css: 'pink' },
  orange:    { hex: '#e88600', light: '#ffdfb0', label: 'Orange',     tiles: [16, 18, 19], houseCost: 100, css: 'orange' },
  red:       { hex: '#d92638', light: '#fac2c8', label: 'Red',        tiles: [21, 23, 24], houseCost: 150, css: 'red' },
  yellow:    { hex: '#e6be0a', light: '#fff4ba', label: 'Yellow',     tiles: [26, 27, 29], houseCost: 150, css: 'yellow' },
  green:     { hex: '#08b83d', light: '#baf2c9', label: 'Green',      tiles: [31, 32, 34], houseCost: 200, css: 'green' },
  purple:    { hex: '#8e22e6', light: '#e2c4fb', label: 'Purple',     tiles: [37, 39],     houseCost: 200, css: 'purple' },
};

export const STATION_TILES = [5, 15, 25, 35];
export const UTILITY_TILES = [12, 28];

export const TILES = [
  { id: 0,  type: 'go',       name: 'GO', shortName: 'GO' },
  { id: 1,  type: 'property', name: 'GUWAHATI', shortName: 'GUWAHATI', group: 'brown', price: 60, mortgage: 30, buildCost: 50, rents: [2, 10, 30, 90, 160, 250] },
  { id: 2,  type: 'chest',    name: 'COMMUNITY CHEST', shortName: 'CHEST' },
  { id: 3,  type: 'property', name: 'BHUBANESWAR', shortName: 'BHUBANESWA\nR', group: 'brown', price: 60, mortgage: 30, buildCost: 50, rents: [4, 20, 60, 180, 320, 450] },
  { id: 4,  type: 'tax',      name: 'INCOME TAX', shortName: 'INCOME TAX', amount: 200 },
  { id: 5,  type: 'station',  name: 'CHENNAI RAILWAY STATION', shortName: 'STATION', price: 200, mortgage: 100, rents: [25, 50, 100, 200] },
  { id: 6,  type: 'property', name: 'PANAJI', shortName: 'PANAJI', group: 'lightblue', price: 100, mortgage: 50, buildCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 7,  type: 'chance',   name: 'CHANCE', shortName: 'CHANCE' },
  { id: 8,  type: 'property', name: 'AGRA', shortName: 'AGRA', group: 'lightblue', price: 100, mortgage: 50, buildCost: 50, rents: [6, 30, 90, 270, 400, 550] },
  { id: 9,  type: 'property', name: 'VADODARA', shortName: 'VADODARA', group: 'lightblue', price: 120, mortgage: 60, buildCost: 50, rents: [8, 40, 100, 300, 450, 600] },
  { id: 10, type: 'jail',     name: 'JAIL / JUST VISITING', shortName: 'JAIL' },
  { id: 11, type: 'property', name: 'LUDHIANA', shortName: 'LUDHIANA', group: 'pink', price: 140, mortgage: 70, buildCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 12, type: 'utility',  name: 'ELECTRIC COMPANY', shortName: 'ELECTRIC', price: 150, mortgage: 75, icon: 'bulb' },
  { id: 13, type: 'property', name: 'PATNA', shortName: 'PATNA', group: 'pink', price: 140, mortgage: 70, buildCost: 100, rents: [10, 50, 150, 450, 625, 750] },
  { id: 14, type: 'property', name: 'BHOPAL', shortName: 'BHOPAL', group: 'pink', price: 160, mortgage: 80, buildCost: 100, rents: [12, 60, 180, 500, 700, 900] },
  { id: 15, type: 'station',  name: 'HOWRAH STATION', shortName: 'STATION', price: 200, mortgage: 100, rents: [25, 50, 100, 200] },
  { id: 16, type: 'property', name: 'INDORE', shortName: 'INDORE', group: 'orange', price: 160, mortgage: 80, buildCost: 100, rents: [12, 60, 180, 500, 700, 900] },
  { id: 17, type: 'chest',    name: 'COMMUNITY CHEST', shortName: 'CHEST' },
  { id: 18, type: 'property', name: 'NAGPUR', shortName: 'NAGPUR', group: 'orange', price: 180, mortgage: 90, buildCost: 100, rents: [14, 70, 200, 550, 750, 950] },
  { id: 19, type: 'property', name: 'KOCHI', shortName: 'KOCHI', group: 'orange', price: 200, mortgage: 100, buildCost: 100, rents: [16, 80, 220, 600, 800, 1000] },
  { id: 20, type: 'parking',  name: 'FREE PARKING', shortName: 'FREE PARKING' },
  { id: 21, type: 'property', name: 'LUCKNOW', shortName: 'LUCKNOW', group: 'red', price: 220, mortgage: 110, buildCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 22, type: 'chance',   name: 'CHANCE', shortName: 'CHANCE' },
  { id: 23, type: 'property', name: 'CHANDIGARH', shortName: 'CHANDIGARH', group: 'red', price: 220, mortgage: 110, buildCost: 150, rents: [18, 90, 250, 700, 875, 1050] },
  { id: 24, type: 'property', name: 'JAIPUR', shortName: 'JAIPUR', group: 'red', price: 240, mortgage: 120, buildCost: 150, rents: [20, 100, 300, 750, 925, 1100] },
  { id: 25, type: 'station',  name: 'NEW DELHI STATION', shortName: 'STATION', price: 200, mortgage: 100, rents: [25, 50, 100, 200] },
  { id: 26, type: 'property', name: 'PUNE', shortName: 'PUNE', group: 'yellow', price: 260, mortgage: 130, buildCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 27, type: 'property', name: 'HYDERABAD', shortName: 'HYDERABAD', group: 'yellow', price: 260, mortgage: 130, buildCost: 150, rents: [22, 110, 330, 800, 975, 1150] },
  { id: 28, type: 'utility',  name: 'WATER WORKS', shortName: 'WATER', price: 150, mortgage: 75, icon: 'water' },
  { id: 29, type: 'property', name: 'AHMEDABAD', shortName: 'AHMEDABAD', group: 'yellow', price: 280, mortgage: 140, buildCost: 150, rents: [24, 120, 360, 850, 1025, 1200] },
  { id: 30, type: 'gotojail', name: 'GO TO JAIL', shortName: 'GO TO JAIL' },
  { id: 31, type: 'property', name: 'KOLKATA', shortName: 'KOLKATA', group: 'green', price: 300, mortgage: 150, buildCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 32, type: 'property', name: 'CHENNAI', shortName: 'CHENNAI', group: 'green', price: 300, mortgage: 150, buildCost: 200, rents: [26, 130, 390, 900, 1100, 1275] },
  { id: 33, type: 'chest',    name: 'COMMUNITY CHEST', shortName: 'CHEST' },
  { id: 34, type: 'property', name: 'BENGALURU', shortName: 'BENGALURU', group: 'green', price: 320, mortgage: 160, buildCost: 200, rents: [28, 150, 450, 1000, 1200, 1400] },
  { id: 35, type: 'station',  name: 'CHHATRAPATI SHIVAJI TERMINUS', shortName: 'STATION', price: 200, mortgage: 100, rents: [25, 50, 100, 200] },
  { id: 36, type: 'chance',   name: 'CHANCE', shortName: 'CHANCE' },
  { id: 37, type: 'property', name: 'DELHI', shortName: 'DELHI', group: 'purple', price: 350, mortgage: 175, buildCost: 200, rents: [35, 175, 500, 1100, 1300, 1500] },
  { id: 38, type: 'tax',      name: 'SUPER TAX', shortName: 'SUPER TAX', amount: 100 },
  { id: 39, type: 'property', name: 'MUMBAI', shortName: 'MUMBAI', group: 'purple', price: 400, mortgage: 200, buildCost: 200, rents: [50, 200, 600, 1400, 1700, 2000] },
];

export const PLAYER_STYLES = [
  { color: '#d32f2f', name: 'Red',    emoji: '👩🏽' },
  { color: '#1565c0', name: 'Blue',   emoji: '👨🏾' },
  { color: '#2e7d32', name: 'Green',  emoji: '👩🏻' },
  { color: '#ef6c00', name: 'Orange', emoji: '👨🏽' },
  { color: '#7b1fa2', name: 'Purple', emoji: '👩🏾' },
  { color: '#00838f', name: 'Teal',   emoji: '👨🏻' },
  { color: '#f9a825', name: 'Gold',   emoji: '🧑🏽' },
];

// Exact 100% Random Chance & Community Chest card pool (drawn uniformly with CSPRNG fairInt)
export const RANDOM_EVENT_CARDS = [
  { id: 'r1',  text: 'Move back 3 spaces.', action: 'moveBy', steps: -3 },
  { id: 'r2',  text: 'Go to Jail without passing GO. (Do not collect ₹200)', action: 'jail' },
  { id: 'r3',  text: 'Move to a random city!', action: 'randomCity', collectGo: true },
  { id: 'r4',  text: 'Pay ₹150 tax.', action: 'cash', amount: -150 },
  { id: 'r5',  text: 'Pay ₹100 tax.', action: 'cash', amount: -100 },
  { id: 'r6',  text: 'Collect ₹10 from all players.', action: 'collectEach', amount: 10 },
  { id: 'r7',  text: 'Collect ₹20 from all players.', action: 'collectEach', amount: 20 },
  { id: 'r8',  text: 'Bank gifts you ₹100.', action: 'cash', amount: 100 },
  { id: 'r9',  text: 'Bank gifts you ₹150.', action: 'cash', amount: 150 },
  { id: 'r10', text: 'Bank gifts you ₹200.', action: 'cash', amount: 200 },
  { id: 'r11', text: 'Go to a random city without passing GO. (Do not collect ₹200)', action: 'randomCity', collectGo: false },
  { id: 'r12', text: 'Go to Jail.', action: 'jail' },
  { id: 'r13', text: 'Get a free card to get out of Jail!', action: 'jailCard' },
];

export const CHANCE_CARDS = RANDOM_EVENT_CARDS;
export const CHEST_CARDS = RANDOM_EVENT_CARDS;
