import React, { useEffect, useState } from 'react';
import { UploadIcon, BellIcon, UserIcon, DownloadIcon, DatabaseIcon, XIcon, CheckIcon, LogOutIcon } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useUser } from '../../contexts/UserContext';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
interface HeaderProps {
  onUploadClick: () => void;
  onAICompanionClick: () => void;
}
export const Header: React.FC<HeaderProps> = ({
  onUploadClick,
  onAICompanionClick
}) => {
  const {
    user,
    logout
  } = useUser();
  const {
    isDataLoaded,
    dateRange,
    setDateRange,
    customDateRange,
    setCustomDateRange,
    currency,
    setCurrency,
    notifications,
    markNotificationAsRead,
    unreadNotificationsCount,
    convertCurrency
  } = useData();
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [tempCustomDateRange, setTempCustomDateRange] = useState(customDateRange);
  // Initialize tempCustomDateRange whenever customDateRange changes
  useEffect(() => {
    setTempCustomDateRange(customDateRange);
  }, [customDateRange]);
  const handleCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCurrency = e.target.value;
    if (newCurrency !== currency) {
      convertCurrency(newCurrency);
    }
  };
  const currencies = ['$', '€', '£', '¥', '₹', '₽', 'kr', 'R$', 'C$', 'A$'];
  const getCurrencyName = (symbol: string) => {
    const currencyNames = {
      $: 'USD (Dollar)',
      '€': 'EUR (Euro)',
      '£': 'GBP (Pound)',
      '¥': 'JPY (Yen)',
      '₹': 'INR (Rupee)',
      '₽': 'RUB (Ruble)',
      kr: 'SEK (Krona)',
      R$: 'BRL (Real)',
      C$: 'CAD (Dollar)',
      A$: 'AUD (Dollar)'
    };
    return currencyNames[symbol] || symbol;
  };
  // Get role-specific label for the user
  const getRoleLabel = () => {
    switch (user?.role) {
      case 'owner':
        return 'TeamRich Consulting LLC';
      case 'accountant':
        return 'Accountant';
      case 'auditor':
        return 'Auditor';
      default:
        return 'User';
    }
  };
  return <header className="bg-white border-b border-gray-200 px-3 sm:px-4 md:px-6 py-2 sm:py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4">
          <button onClick={onUploadClick} className="flex items-center px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors">
            <UploadIcon size={14} className="mr-1 sm:mr-2 flex-shrink-0" />
            <span className="hidden sm:inline">Upload Data</span>
            <span className="sm:hidden">Upload</span>
          </button>
          <a href="/sample-data" onClick={e => {
          e.preventDefault();
          const sampleDataElement = document.getElementById('sample-data-section');
          if (sampleDataElement) {
            sampleDataElement.scrollIntoView({
              behavior: 'smooth'
            });
          }
        }} className="flex items-center px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors">
            <DownloadIcon size={14} className="mr-1 sm:mr-2 flex-shrink-0" />
            <span className="hidden sm:inline">Sample Data</span>
            <span className="sm:hidden">Sample</span>
          </a>
          {isDataLoaded && <div className="flex items-center px-3 py-2 text-sm bg-green-50 text-green-700 rounded-md border border-green-200">
              <DatabaseIcon size={16} className="mr-2 text-green-600" />
              <span>Data Loaded</span>
            </div>}
        </div>
        <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4">
          {isDataLoaded && <div className="flex items-center space-x-2 sm:space-x-3">
              <select className="border rounded px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm bg-white" value={currency} onChange={handleCurrencyChange} title="Select currency">
                {currencies.map(curr => <option key={curr} value={curr}>
                    <span className="hidden sm:inline">{curr} - {getCurrencyName(curr)}</span>
                    <span className="sm:hidden">{curr}</span>
                  </option>)}
              </select>
            </div>}
          <div className="relative">
            <button className="relative p-2 text-gray-500 hover:text-gray-700 transition-colors" onClick={() => setShowNotifications(!showNotifications)}>
              <BellIcon size={20} />
              {unreadNotificationsCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>}
            </button>
            {showNotifications && <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-lg shadow-lg z-10 border overflow-hidden">
                <div className="p-3 border-b flex justify-between items-center">
                  <h3 className="font-medium">Notifications</h3>
                  <button onClick={() => setShowNotifications(false)} className="text-gray-400 hover:text-gray-600">
                    <XIcon size={16} />
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? <div className="p-4 text-center text-gray-500">
                      No notifications
                    </div> : notifications.map(notification => <div key={notification.id} className={`p-3 border-b hover:bg-gray-50 ${!notification.read ? 'bg-blue-50' : ''}`}>
                        <div className="flex justify-between">
                          <h4 className="text-sm font-medium">
                            {notification.title}
                          </h4>
                          <span className="text-xs text-gray-500">
                            {notification.date.toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {notification.message}
                        </p>
                        {!notification.read && <button onClick={() => markNotificationAsRead(notification.id)} className="mt-2 text-xs text-indigo-600 flex items-center">
                            <CheckIcon size={12} className="mr-1" />
                            Mark as read
                          </button>}
                      </div>)}
                </div>
              </div>}
          </div>
          <div className="relative">
            <button onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center">
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center overflow-hidden">
                {user?.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" /> : <UserIcon size={16} className="text-indigo-500" />}
              </div>
              <div className="ml-2 text-left">
                <div className="text-sm font-medium">
                  {user?.name || 'User'}
                </div>
                <div className="text-xs text-gray-500">{getRoleLabel()}</div>
              </div>
            </button>
            {showUserMenu && <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg z-10 border overflow-hidden">
                <div className="p-3 border-b">
                  <div className="font-medium">{user?.name}</div>
                  <div className="text-sm text-gray-500">{user?.email}</div>
                </div>
                <div className="p-2">
                  <button onClick={() => {
                setShowUserMenu(false);
                logout();
              }} className="w-full flex items-center px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">
                    <LogOutIcon size={16} className="mr-2 text-gray-500" />
                    Sign Out
                  </button>
                </div>
              </div>}
          </div>
        </div>
      </div>
    </header>;
};