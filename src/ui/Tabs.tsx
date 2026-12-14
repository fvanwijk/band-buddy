import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { IconAlertCircle } from '@tabler/icons-react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type TabItem = {
  content: ReactNode;
  hasError?: boolean;
  id: string;
  label: string;
};

type TabsProps = {
  activeTabId: string;
  /** Rendered between the tab list and the tab content, regardless of the active tab */
  banner?: ReactNode;
  getTabHref: (tabId: string) => string;
  tabs: TabItem[];
  unmount?: boolean;
};

export function Tabs({ activeTabId, banner, getTabHref, tabs, unmount = true }: TabsProps) {
  const selectedIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTabId),
  );

  // Headless UI swallows Enter/Space on tabs; forward them as a click so the link navigates
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.currentTarget.click();
    }
  };

  return (
    <TabGroup selectedIndex={selectedIndex}>
      <TabList className="flex gap-2 border-b border-slate-800">
        {tabs.map((tab) => (
          <Tab
            as={Link}
            key={tab.id}
            onKeyDown={handleKeyDown}
            to={getTabHref(tab.id)}
            className={({ selected }: { selected: boolean }) =>
              [
                'flex items-center rounded-t-lg border-b-2 px-4 py-2 text-sm font-semibold transition',
                selected
                  ? 'border-brand-400 text-brand-100 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200',
              ].join(' ')
            }
          >
            {tab.label}
            {tab.hasError && <IconAlertCircle className="ml-1 inline-block h-4 w-4 text-red-400" />}
          </Tab>
        ))}
      </TabList>
      {banner && <div className="pt-6">{banner}</div>}
      <TabPanels className="pt-6">
        {tabs.map((tab, index) => (
          <TabPanel
            key={tab.id}
            className="focus:outline-none"
            unmount={unmount}
            style={{ display: selectedIndex === index ? 'block' : 'none' }}
          >
            {tab.content}
          </TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
}
