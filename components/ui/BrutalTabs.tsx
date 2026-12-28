'use client'

import { cn } from '@/lib/utils'
import { useState } from 'react'

interface Tab {
  id: string
  label: string
  content: React.ReactNode
}

interface BrutalTabsProps {
  tabs: Tab[]
  defaultTab?: string
  /** Sterowanie z zewnątrz (np. link „Załóż konto →” w karcie logowania). */
  activeTab?: string
  onTabChange?: (tabId: string) => void
  className?: string
}

export default function BrutalTabs({
  tabs,
  defaultTab,
  activeTab: controlledTab,
  onTabChange,
  className
}: BrutalTabsProps) {
  const [internalTab, setInternalTab] = useState(defaultTab || tabs[0]?.id)
  const activeTab = controlledTab ?? internalTab

  const handleTabChange = (tabId: string) => {
    setInternalTab(tabId)
    onTabChange?.(tabId)
  }

  const activeTabContent = tabs.find(tab => tab.id === activeTab)?.content

  return (
    <div className={cn('space-y-6', className)}>
      <div className="grid grid-flow-col auto-cols-fr border-b border-pedro-dark/20">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={cn(
              'min-h-[48px] px-3 font-bold border-b-[3px] -mb-px',
              activeTab === tab.id ? 'border-pedro-purple text-pedro-dark' : 'border-transparent text-gray-600 hover:text-pedro-dark'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div key={activeTab}>{activeTabContent}</div>
    </div>
  )
}
