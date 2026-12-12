import React, { createContext, useContext, useEffect, useState } from 'react';
import { LocationItem, PropertyCategory, SubscriptionPlan, WebsiteSettings } from '@/src/types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_POPULAR_LOCATIONS,
  DEFAULT_SUBSCRIPTION_PLANS,
  DEFAULT_WEBSITE_SETTINGS,
} from '@/src/data/mpLocations';
import {
  subscribeCategories,
  subscribeLocations,
  subscribeSubscriptionPlans,
  subscribeWebsiteSettings,
} from '@/src/services/firebase/firestoreService';

interface SettingsContextValue {
  settings: WebsiteSettings;
  categories: PropertyCategory[];
  plans: SubscriptionPlan[];
  locations: LocationItem[];
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<WebsiteSettings>({
    ...DEFAULT_WEBSITE_SETTINGS,
    updatedAt: '',
  });
  const [categories, setCategories] = useState<PropertyCategory[]>(DEFAULT_CATEGORIES);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_SUBSCRIPTION_PLANS);
  const [locations, setLocations] = useState<LocationItem[]>(DEFAULT_POPULAR_LOCATIONS);

  useEffect(() => {
    const unsubSettings = subscribeWebsiteSettings(setSettings);
    const unsubCats = subscribeCategories(setCategories);
    const unsubPlans = subscribeSubscriptionPlans(setPlans);
    const unsubLocs = subscribeLocations(setLocations);
    return () => {
      unsubSettings();
      unsubCats();
      unsubPlans();
      unsubLocs();
    };
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, categories, plans, locations }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
