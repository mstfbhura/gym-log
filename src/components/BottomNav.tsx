import * as stylex from '@stylexjs/stylex';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Stack';
import {Link} from '@astryxdesign/core/Link';
import {Icon} from '@astryxdesign/core/Icon';
import {Text} from '@astryxdesign/core/Text';
import type {View} from '../lib/ui';
import type {NavItem} from '../App';

const s = stylex.create({
  bar: {
    position: 'fixed',
    insetInline: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: 'var(--color-background-surface)',
    borderTopWidth: 1,
    borderTopStyle: 'solid',
    borderTopColor: 'var(--color-border)',
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  item: {
    minHeight: 56,
    color: 'var(--color-text-secondary)',
    WebkitTapHighlightColor: 'transparent',
  },
  on: {color: 'var(--color-text-primary)'},
  pill: {
    paddingInline: 'var(--spacing-3)',
    paddingBlock: 'var(--spacing-0-5)',
    borderRadius: 'var(--radius-full)',
  },
  pillOn: {backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)'},
  // Keeps the last of the page clear of the fixed bar.
  spacer: {height: 'calc(64px + env(safe-area-inset-bottom))'},
});

/** Phone navigation: a fixed tab bar at the bottom of the screen. */
export function BottomNav({items, view}: {items: NavItem[]; view: View}) {
  return (
    <HStack as="nav" aria-label="Main" xstyle={s.bar}>
      {items.map(([v, label, I]) => {
        const on = v === view;
        return (
          <StackItem key={v} size="fill">
            <Link href={'#' + v} color="inherit">
              <VStack gap={0.5} hAlign="center" vAlign="center" xstyle={[s.item, on && s.on]}>
                <HStack xstyle={[s.pill, on && s.pillOn]}>
                  <Icon icon={I} size="sm" color="inherit" />
                </HStack>
                <Text size="2xs" weight={on ? 'semibold' : 'medium'} color="inherit">
                  {label}
                </Text>
              </VStack>
            </Link>
          </StackItem>
        );
      })}
    </HStack>
  );
}

export const BottomNavSpacer = () => <VStack aria-hidden xstyle={s.spacer} />;
