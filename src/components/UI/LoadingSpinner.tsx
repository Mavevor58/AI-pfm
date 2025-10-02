import React from 'react';
import { Loader2Icon } from 'lucide-react';
export const LoadingSpinner: React.FC = () => {
  return <div className="min-h-screen bg-indigo-900 flex flex-col items-center justify-center">
      <Loader2Icon size={48} className="text-white animate-spin mb-4" />
      <h2 className="text-xl font-medium text-white">
        Loading your dashboard...
      </h2>
      <p className="text-indigo-300 mt-2">Preparing your financial data</p>
    </div>;
};