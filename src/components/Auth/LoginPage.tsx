import React, { useState } from 'react';
import { UserIcon, LockIcon, LogInIcon, BriefcaseIcon } from 'lucide-react';
import { useUser, User, UserRole } from '../../contexts/UserContext';
interface LoginPageProps {
  onLogin: () => void;
}
// Demo user accounts
const demoUsers = [{
  id: '1',
  name: 'John Smith',
  email: 'owner@finboard.com',
  password: 'password123',
  role: 'owner' as UserRole,
  companyName: 'Small Business LLC',
  avatar: 'https://randomuser.me/api/portraits/men/41.jpg'
}, {
  id: '2',
  name: 'Sarah Johnson',
  email: 'accountant@finboard.com',
  password: 'password123',
  role: 'accountant' as UserRole,
  companyName: 'Small Business LLC',
  avatar: 'https://randomuser.me/api/portraits/women/33.jpg'
}, {
  id: '3',
  name: 'Michael Chen',
  email: 'auditor@finboard.com',
  password: 'password123',
  role: 'auditor' as UserRole,
  companyName: 'Small Business LLC',
  avatar: 'https://randomuser.me/api/portraits/men/52.jpg'
}];
export const LoginPage: React.FC<LoginPageProps> = ({
  onLogin
}) => {
  const {
    setUser
  } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('');
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Find user by email and password
    const user = demoUsers.find(u => u.email === email && u.password === password);
    // If user selected a specific role, check if it matches
    if (selectedRole && user && user.role !== selectedRole) {
      setError(`This email is registered as a ${user.role}, not as a ${selectedRole}`);
      return;
    }
    if (user) {
      setError('');
      // Set the authenticated user in context
      const {
        password: _,
        ...userWithoutPassword
      } = user;
      setUser(userWithoutPassword);
      onLogin();
    } else {
      setError('Invalid email or password');
    }
  };
  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    // Auto-fill the email field with the selected role's demo email
    const demoUser = demoUsers.find(user => user.role === role);
    if (demoUser) {
      setEmail(demoUser.email);
      setPassword('password123'); // Pre-fill the password for demo
    }
  };
  return <div className="min-h-screen bg-indigo-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-indigo-900">FinBoard</h1>
            <p className="text-gray-500 mt-2">Financial Management Dashboard</p>
          </div>
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-3">Select your role:</p>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => handleRoleSelect('owner')} className={`p-3 rounded-md border text-sm flex flex-col items-center justify-center ${selectedRole === 'owner' ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                <BriefcaseIcon size={20} className="mb-1" />
                <span>TeamRich Consulting LLC</span>
              </button>
              <button onClick={() => handleRoleSelect('accountant')} className={`p-3 rounded-md border text-sm flex flex-col items-center justify-center ${selectedRole === 'accountant' ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                <BriefcaseIcon size={20} className="mb-1" />
                <span>Accountant</span>
              </button>
              <button onClick={() => handleRoleSelect('auditor')} className={`p-3 rounded-md border text-sm flex flex-col items-center justify-center ${selectedRole === 'auditor' ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                <BriefcaseIcon size={20} className="mb-1" />
                <span>Auditor</span>
              </button>
            </div>
          </div>
          {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
              {error}
            </div>}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon size={18} className="text-gray-400" />
                </div>
                <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter your email" />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockIcon size={18} className="text-gray-400" />
                </div>
                <input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" placeholder="Enter your password" />
              </div>
            </div>
            <div>
              <button type="submit" className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                <LogInIcon size={18} className="mr-2" />
                Sign in
              </button>
            </div>
          </form>
          <div className="mt-8 p-4 bg-gray-50 rounded-md border border-gray-200">
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Demo Credentials
            </h3>
            <div className="space-y-3">
              {demoUsers.map(demoUser => <div key={demoUser.id} className="text-sm grid grid-cols-2 gap-1">
                  <div className="text-gray-500 capitalize">
                    {demoUser.role}:
                  </div>
                  <div className="font-mono text-indigo-600">
                    {demoUser.email}
                  </div>
                </div>)}
              <div className="text-gray-500">Password (all):</div>
              <div className="font-mono text-indigo-600">password123</div>
            </div>
          </div>
        </div>
      </div>
    </div>;
};