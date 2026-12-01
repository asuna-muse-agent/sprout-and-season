// Seasons and weather for Sprout & Season. A year is 4 seasons of 28 days.
// Each season has its own palette, so the garden visibly changes as the
// calendar turns — spring blossom, summer gold, autumn amber, winter blue.

import { DAYS_PER_SEASON } from './config.js';

export const SEASONS = [
  {
    name: 'Spring', icon: '🌸', sky: '#aee3f5', grass: '#7ec850',
    grassDark: '#5da83c', soil: '#7a5230', soilWet: '#4e3018',
    accent: '#ff8fb3', leaf: '#58b368',
  },
  {
    name: 'Summer', icon: '☀️', sky: '#8fd4ff', grass: '#69b844',
    grassDark: '#4c9a32', soil: '#8a5a33', soilWet: '#5a3a1c',
    accent: '#ffd23e', leaf: '#3f9e4d',
  },
  {
    name: 'Autumn', icon: '🍂', sky: '#f7c98b', grass: '#c9a13b',
    grassDark: '#a67c2e', soil: '#7d4f28', soilWet: '#523214',
    accent: '#f5820d', leaf: '#d97b29',
  },
  {
    name: 'Winter', icon: '❄️', sky: '#cfe4f7', grass: '#cfe0d8',
    grassDark: '#a8c4b8', soil: '#6b4a2e', soilWet: '#452c17',
    accent: '#7fb3e8', leaf: '#7fae8e',
  },
];

/** Season index (0-3) for a day number within a year (1-112). */
export function seasonOfDay(day) {
  return Math.floor(((day - 1) % (DAYS_PER_SEASON * 4)) / DAYS_PER_SEASON);
}

/** Day within the season (1-28). */
export function dayOfSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Year number (1-based) for an absolute day count. */
export function yearOfDay(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * 4)) + 1;
}

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀️' },
  { id: 'cloudy', name: 'Cloudy', icon: '⛅' },
  { id: 'rain', name: 'Rain', icon: '🌧️' },
];

/** Roll the weather for a day from the day's seeded RNG. Rain waters soil. */
export function weatherForDay(day, rng) {
  const roll = rng.next();
  if (roll < 0.22) return WEATHERS[2];
  if (roll < 0.45) return WEATHERS[1];
  return WEATHERS[0];
}
