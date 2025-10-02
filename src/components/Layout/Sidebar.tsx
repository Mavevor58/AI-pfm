import React from 'react';
import { BarChart2Icon, ClipboardCheckIcon, FileTextIcon, AlertTriangleIcon, HomeIcon, LogOutIcon, BrainIcon } from 'lucide-react';
import { useUser, UserRole } from '../../contexts/UserContext';
import { ViewSwitcher } from './ViewSwitcher';
interface SidebarProps {
  activeModule: string;
  setActiveModule: (module: string) => void;
  userRole: UserRole;
}
export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  setActiveModule,
  userRole
}) => {
  const {
    logout
  } = useUser();
  // Define which menu items are visible to which roles
  const getMenuItemsForRole = (role: UserRole) => {
    const allMenuItems = [{
      id: 'dashboard',
      label: 'Dashboard',
      icon: <HomeIcon size={20} />,
      visibleTo: ['owner', 'accountant', 'auditor']
    }, {
      id: 'accounting',
      label: 'Accounting',
      icon: <BarChart2Icon size={20} />,
      visibleTo: ['owner', 'accountant']
    }, {
      id: 'compliance',
      label: 'Compliance',
      icon: <ClipboardCheckIcon size={20} />,
      visibleTo: ['owner', 'accountant', 'auditor']
    }, {
      id: 'tax',
      label: 'Tax Filing',
      icon: <FileTextIcon size={20} />,
      visibleTo: ['owner', 'accountant']
    }, {
      id: 'fraud',
      label: 'Fraud Monitoring',
      icon: <AlertTriangleIcon size={20} />,
      visibleTo: ['owner', 'auditor']
    }, {
      id: 'predictive',
      label: 'Predictive Analytics',
      icon: <BrainIcon size={20} />,
      visibleTo: ['owner', 'accountant', 'auditor']
    }];
    return allMenuItems.filter(item => item.visibleTo.includes(role));
  };
  const menuItems = getMenuItemsForRole(userRole);
  // Handle logout
  const handleLogout = () => {
    logout();
  };
  return <div className="w-64 lg:w-64 md:w-56 sm:w-48 bg-indigo-900 text-white flex flex-col h-full">
      <div className="p-3 sm:p-4 md:p-5 border-b border-indigo-800">
        <h1 className="text-lg sm:text-xl md:text-2xl font-bold">FinBoard</h1>
        <p className="text-xs text-indigo-300 mt-1 hidden sm:block">
          Financial Management Dashboard
        </p>
      </div>
      <nav className="flex-1 py-4">
        <ul>
          {menuItems.map(item => <li key={item.id}>
              <button onClick={() => setActiveModule(item.id)} className={`w-full flex items-center px-3 sm:px-4 md:px-5 py-2 sm:py-3 transition-colors ${activeModule === item.id ? 'bg-indigo-800 text-white' : 'text-indigo-300 hover:bg-indigo-800 hover:text-white'}`}>
                <span className="mr-2 sm:mr-3 flex-shrink-0">{item.icon}</span>
                <span className="text-sm sm:text-base truncate">{item.label}</span>
              </button>
            </li>)}
        </ul>
      </nav>
      
      {/* View Switcher for Owners */}
      <div className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 border-t border-indigo-800">
        <ViewSwitcher />
      </div>
      
      <div className="p-2 sm:p-3 md:p-4 border-t border-indigo-800">
        <button onClick={handleLogout} className="flex items-center text-indigo-300 hover:text-white transition-colors">
          <LogOutIcon size={16} className="mr-2 flex-shrink-0" />
          <span className="text-sm sm:text-base">Log Out</span>
        </button>
      </div>
    </div>;
};