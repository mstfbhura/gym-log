import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * FITCORE: crimson red on warm near-black.
 * Each value is a [light, dark] pair.
 */
export const fitcoreTheme = defineTheme({
  name: 'fitcore',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#DC2626', '#DC2626'],
    '--color-accent-muted': ['#DC262626', '#DC262640'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-text-accent': ['#B91C1C', '#FF7A7A'],
    '--color-icon-accent': ['#B91C1C', '#FF7A7A'],
    '--color-background-body': ['#F5F3F3', '#121011'],
    '--color-background-surface': ['#FFFFFF', '#1B1718'],
    '--color-background-card': ['#FFFFFF', '#1B1718'],
    '--color-background-popover': ['#FFFFFF', '#241F20'],
    '--color-text-primary': ['#1A1213', '#F2EBEB'],
    '--color-text-secondary': ['#685A5C', '#A3969A'],
  },
});
