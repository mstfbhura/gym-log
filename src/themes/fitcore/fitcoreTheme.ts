import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * FITCORE: charcoal and lime, from the original single-file app.
 * Each value is a [light, dark] pair.
 */
export const fitcoreTheme = defineTheme({
  name: 'fitcore',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#B9E82B', '#C6F432'],
    '--color-accent-muted': ['#B9E82B40', '#C6F43226'],
    '--color-on-accent': ['#111311', '#111311'],
    '--color-text-accent': ['#4B7A00', '#C6F432'],
    '--color-icon-accent': ['#4B7A00', '#C6F432'],
    '--color-background-body': ['#F2F4EE', '#111311'],
    '--color-background-surface': ['#FFFFFF', '#1A1D1A'],
    '--color-background-card': ['#FFFFFF', '#1A1D1A'],
    '--color-background-popover': ['#FFFFFF', '#222622'],
    '--color-text-primary': ['#151815', '#EEF2EA'],
    '--color-text-secondary': ['#5B6357', '#9AA294'],
  },
});
