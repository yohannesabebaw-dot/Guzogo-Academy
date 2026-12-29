import React from 'react';
import { RealPlatformCard } from '../course/RealPlatformCard';

export const RealPlatformsHubView: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-2">
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
          Live Production &amp; Training Portals
        </span>
        <h1>Real Platforms Hub</h1>
        <p className="text-[17px] text-brand-muted leading-[1.7] max-w-3xl">
          Launch your real GuzoGo Call Center Portal, Partner Portal, and Amadeus Selling
          Platform Connect accounts as each module unlocks. Complete every setup and practical
          checklist item inside your live account.
        </p>
      </div>

      <div className="space-y-6">
        <RealPlatformCard platformId="call-center" mode="both" />
        <RealPlatformCard platformId="partner-portal" mode="both" />
        <RealPlatformCard platformId="amadeus" mode="both" />
      </div>
    </div>
  );
};
