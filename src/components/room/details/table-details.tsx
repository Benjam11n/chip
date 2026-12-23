import { Tabs } from "@base-ui/react/tabs";

import { HistoryTab } from "./history-tab.tsx";
import { PlayersTab } from "./players-tab.tsx";
import { RankingsTab } from "./rankings-tab.tsx";
import { SettingsTab } from "./settings-tab.tsx";

const TABS = [
  ["Players", PlayersTab],
  ["History", HistoryTab],
  ["Rankings", RankingsTab],
  ["Settings", SettingsTab],
] as const;

/** Everything about the table that isn't the current move. */
export function TableDetails() {
  return (
    <Tabs.Root className="flex h-[68dvh] min-h-0 w-full flex-col lg:h-auto" defaultValue="Players">
      <Tabs.List className="relative mb-3 grid shrink-0 grid-cols-4 rounded-xl bg-well p-1">
        {TABS.map(([name]) => (
          <Tabs.Tab
            className="z-10 h-9 rounded-lg text-sm font-medium text-dim transition-colors data-active:text-ground"
            key={name}
            value={name}
          >
            {name}
          </Tabs.Tab>
        ))}
        <Tabs.Indicator className="absolute top-1 left-0 h-9 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-lg bg-fg transition-[translate,width] duration-300 ease-out" />
      </Tabs.List>
      {TABS.map(([name, Content]) => (
        <Tabs.Panel
          className="min-h-0 overflow-y-auto overscroll-contain focus-visible:outline-none"
          key={name}
          value={name}
        >
          <Content />
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
