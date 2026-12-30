// Exact Indian BUSINESS board transcribed from screenshots
export const STARTING_CASH = 1000;
export const GO_SALARY = 200;
export const JAIL_FINE = 50;
export const MAX_PLAYERS = 7;

export const COLOR_GROUPS = {
  brown:     { hex: '#8b4513', light: '#d7b89c', label: 'Brown',     tiles: [1, 3],       houseCost: 50 },
  lightblue: { hex: '#1e90ff', light: '#b3d9ff', label: 'Light Blue',tiles: [6, 8, 9],    houseCost: 50 },
  pink:      { hex: '#d81b9c', light: '#f4b6e0', label: 'Pink',      tiles: [11, 13, 14], houseCost: 100 },
  orange:    { hex: '#f57c00', light: '#ffd4a3', label: 'Orange',    tiles: [16, 18, 19], houseCost: 100 },
  red:       { hex: '#d32f2f', light: '#f7baba', label: 'Red',       tiles: [21, 23, 24], houseCost: 150 },
  yellow:    { hex: '#fbc02d', light: '#fff2b2', label: 'Yellow',    tiles: [26, 27, 29], houseCost: 150 },
  green:     { hex: '#2e7d32', light: '#b7e1b9', label: 'Green',     tiles: [31, 32, 34], houseCost: 200 },
  purple:    { hex: '#7b1fa2', light: '#e1bee7', label: 'Purple',    tiles: [37, 39],     houseCost: 200 },
};

export const STATION_TILES = [5, 15, 25, 35];
export const UTILITY_TILES = [12, 28];

export const TILES = [
  { id: 0,  type: 'go',       name: 'GO', shortName: 'GO' },
  { id: 1,  type: 'property', name: 'GUWAHATI', shortName: 'GUWAHATI', group: 'brown', price: 60, mortgage: 30, buildCost: 50, rents: [2, 10, 30, 90, 160, 250] },
  { id: 2,  type: 'chest',    name: 'COMMUNITY CHEST', shortName: 'CHEST' },
  { id: 3,  type: 'property', name: 'BHUBANESWAR', shortName: 'BHUBAN-\nESWAR', group: 'brown', price: 60, mortgage: 30, buildCost: 50, rents: [4, 20, 60, 180, 320, 450] },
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
  { color: '#e53935', name: 'Red',    emoji: '👩🏽' },
  { color: '#1e88e5', name: 'Blue',   emoji: '👨🏾' },
  { color: '#43a047', name: 'Green',  emoji: '👩🏻' },
  { color: '#fb8c00', name: 'Orange', emoji: '👨🏽' },
  { color: '#8e24aa', name: 'Purple', emoji: '👩🏾' },
  { color: '#00897b', name: 'Teal',   emoji: '👨🏻' },
  { color: '#f9a825', name: 'Gold',   emoji: '🧑🏽' },
];

export const CHANCE_CARDS = [
  { id: 'c1',  text: 'Advance to GO. Collect ₹200.', action: 'moveTo', target: 0, collectGo: true },
  { id: 'c2',  text: 'Advance to Jaipur. If you pass GO, collect ₹200.', action: 'moveTo', target: 24, collectGo: true },
  { id: 'c3',  text: 'Advance to Ludhiana. If you pass GO, collect ₹200.', action: 'moveTo', target: 11, collectGo: true },
  { id: 'c4',  text: 'Advance to Mumbai.', action: 'moveTo', target: 39, collectGo: true },
  { id: 'c5',  text: 'Take a trip to Chennai Railway Station. If you pass GO, collect ₹200.', action: 'moveTo', target: 5, collectGo: true },
  { id: 'c6',  text: 'Advance to nearest Railway Station. Pay double rent if owned.', action: 'nearestStation' },
  { id: 'c7',  text: 'Advance to nearest Utility.', action: 'nearestUtility' },
  { id: 'c8',  text: 'Bank pays you dividend of ₹50.', action: 'cash', amount: 50 },
  { id: 'c9',  text: 'Your building loan matures. Collect ₹150.', action: 'cash', amount: 150 },
  { id: 'c10', text: 'You have won a crossword competition. Collect ₹100.', action: 'cash', amount: 100 },
  { id: 'c11', text: 'Speeding fine: Pay ₹15.', action: 'cash', amount: -15 },
  { id: 'c12', text: 'Go back 3 spaces.', action: 'moveBy', steps: -3 },
  { id: 'c13', text: 'Go directly to Jail. Do not pass GO, do not collect ₹200.', action: 'jail' },
  { id: 'c14', text: 'Get Out of Jail Free card. Keep until needed.', action: 'jailCard' },
  { id: 'c15', text: 'Make general repairs: Pay ₹25 per house and ₹100 per hotel.', action: 'repairs', house: 25, hotel: 100 },
  { id: 'c16', text: 'Elected Chairman of the Board. Pay each player ₹50.', action: 'payEach', amount: 50 },
];

export const CHEST_CARDS = [
  { id: 'k1',  text: 'Advance to GO. Collect ₹200.', action: 'moveTo', target: 0, collectGo: true },
  { id: 'k2',  text: 'Bank error in your favour. Collect ₹200.', action: 'cash', amount: 200 },
  { id: 'k3',  text: 'Doctor’s fee. Pay ₹50.', action: 'cash', amount: -50 },
  { id: 'k4',  text: 'From sale of stock you get ₹50.', action: 'cash', amount: 50 },
  { id: 'k5',  text: 'Holiday fund matures. Receive ₹100.', action: 'cash', amount: 100 },
  { id: 'k6',  text: 'Income tax refund. Collect ₹20.', action: 'cash', amount: 20 },
  { id: 'k7',  text: 'It is your birthday! Collect ₹10 from every player.', action: 'collectEach', amount: 10 },
  { id: 'k8',  text: 'Life insurance matures. Collect ₹100.', action: 'cash', amount: 100 },
  { id: 'k9',  text: 'Pay hospital fees of ₹100.', action: 'cash', amount: -100 },
  { id: 'k10', text: 'Pay school fees of ₹50.', action: 'cash', amount: -50 },
  { id: 'k11', text: 'Receive ₹25 consultancy fee.', action: 'cash', amount: 25 },
  { id: 'k12', text: 'You have won second prize in a beauty contest. Collect ₹10.', action: 'cash', amount: 10 },
  { id: 'k13', text: 'You inherit ₹100.', action: 'cash', amount: 100 },
  { id: 'k14', text: 'Get Out of Jail Free card. Keep until needed.', action: 'jailCard' },
  { id: 'k15', text: 'Go directly to Jail. Do not pass GO, do not collect ₹200.', action: 'jail' },
  { id: 'k16', text: 'Street repairs: Pay ₹40 per house and ₹115 per hotel.', action: 'repairs', house: 40, hotel: 115 },
];
