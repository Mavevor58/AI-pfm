import React, { useState, createContext, useContext } from 'react';
export type UserRole = 'owner' | 'accountant' | 'auditor';
export type ViewRole = 'owner' | 'accountant' | 'auditor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  companyName: string;
}

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
  logout: () => void;
  // View switching functionality for owners
  currentView: ViewRole;
  setCurrentView: (view: ViewRole) => void;
  getEffectiveRole: () => UserRole;
}
const UserContext = createContext<UserContextType | undefined>(undefined);
export const UserProvider: React.FC<{
  children: ReactNode;
}> = ({
  children
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewRole>('owner');
  
  const logout = () => {
    setUser(null);
    setCurrentView('owner'); // Reset view to owner on logout
  };
  
  const isAuthenticated = user !== null;
  
  // Get the effective role - for owners, use currentView; for others, use their actual role
  const getEffectiveRole = (): UserRole => {
    if (!user) return 'owner';
    if (user.role === 'owner') {
      return currentView;
    }
    return user.role;
  };
  
  // Reset view when user changes (unless it's the same user)
  const handleSetUser = (newUser: User | null) => {
    setUser(newUser);
    if (newUser && newUser.role !== 'owner') {
      // Non-owners can only view as themselves
      setCurrentView(newUser.role);
    } else if (newUser && newUser.role === 'owner') {
      // Owners default to owner view
      setCurrentView('owner');
    }
  };
  
  return <UserContext.Provider value={{
    user,
    setUser: handleSetUser,
    isAuthenticated,
    logout,
    currentView,
    setCurrentView,
    getEffectiveRole
  }}>
      {children}
    </UserContext.Provider>;
};
export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};