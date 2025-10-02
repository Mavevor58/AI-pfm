import React, { useState, useRef, useEffect } from 'react';
import { EyeIcon, UserIcon, ClipboardCheckIcon, AlertTriangleIcon, ChevronDownIcon } from 'lucide-react';
import { useUser, ViewRole } from '../../contexts/UserContext';

export const ViewSwitcher: React.FC = () => {
  const { user, currentView, setCurrentView, getEffectiveRole } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Only show view switcher for owners
  if (!user || user.role !== 'owner') {
    return null;
  }

  const viewOptions: { value: ViewRole; label: string; icon: React.ReactNode; description: string }[] = [
    {
      value: 'owner',
      label: 'Owner View',
      icon: <UserIcon size={16} />,
      description: 'Full system access with all features'
    },
    {
      value: 'accountant',
      label: 'Accountant View',
      icon: <ClipboardCheckIcon size={16} />,
      description: 'Accounting, compliance, and tax filing access'
    },
    {
      value: 'auditor',
      label: 'Auditor View',
      icon: <AlertTriangleIcon size={16} />,
      description: 'Dashboard, compliance, and fraud monitoring access'
    }
  ];

  const handleViewChange = (view: ViewRole) => {
    setCurrentView(view);
    setIsOpen(false);
  };

  const currentViewOption = viewOptions.find(option => option.value === currentView);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 bg-indigo-800 hover:bg-indigo-700 rounded-md transition-colors"
      >
        <div className="flex items-center space-x-2">
          <EyeIcon size={16} className="text-indigo-200" />
          <span className="text-sm text-indigo-200">Viewing as:</span>
          <div className="flex items-center space-x-1">
            {currentViewOption?.icon}
            <span className="text-sm font-medium text-white">
              {currentViewOption?.label}
            </span>
          </div>
        </div>
        <ChevronDownIcon 
          size={16} 
          className={`text-indigo-200 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>
      
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50">
          <div className="p-3 border-b border-gray-200">
            <h3 className="text-sm font-medium text-gray-900">Switch View</h3>
            <p className="text-xs text-gray-500 mt-1">
              See how the system appears to different user roles
            </p>
          </div>
          
          <div className="p-2">
            {viewOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => handleViewChange(option.value)}
                className={`w-full flex items-start space-x-3 p-3 rounded-md text-left transition-colors ${
                  currentView === option.value
                    ? 'bg-indigo-50 border border-indigo-200'
                    : 'hover:bg-gray-50 border border-transparent'
                }`}
              >
                <div className={`flex-shrink-0 p-1.5 rounded-full ${
                  currentView === option.value
                    ? 'bg-indigo-100 text-indigo-600'
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {option.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-medium ${
                      currentView === option.value ? 'text-indigo-900' : 'text-gray-900'
                    }`}>
                      {option.label}
                    </span>
                    {currentView === option.value && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {option.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
          
          <div className="p-3 border-t border-gray-200 bg-gray-50">
            <p className="text-xs text-gray-600">
              <strong>Note:</strong> This only changes your view. Your actual permissions remain as the business owner.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
