import {LayoutFooter} from '@astryxdesign/core/Layout';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {go, type View} from '../lib/ui';
import type {NavItem} from '../App';

/** Phone navigation: tabs in the page layout's footer, below the scrolling content. */
export function BottomNav({items, view}: {items: NavItem[]; view: View}) {
  return (
    <LayoutFooter label="Main" role="navigation" hasDivider padding={1}>
      <TabList value={view} onChange={v => go(v as View)} layout="fill" size="md">
        {items.map(([v, label]) => (
          <Tab key={v} value={v} label={label} href={'#' + v} />
        ))}
      </TabList>
    </LayoutFooter>
  );
}
