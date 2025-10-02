import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/Layout/Sidebar';
import { Header } from './components/Layout/Header';
import { DashboardHome } from './components/Dashboard/DashboardHome';
import { AccountingModule } from './components/Modules/Accounting/AccountingModule';
import { ComplianceModule } from './components/Modules/Compliance/ComplianceModule';
import { TaxFilingModule } from './components/Modules/TaxFiling/TaxFilingModule';
import { FraudMonitoringModule } from './components/Modules/FraudMonitoring/FraudMonitoringModule';
import { PredictiveAnalyticsDashboard } from './components/AI/PredictiveAnalytics/PredictiveAnalyticsDashboard';
import { FileUploadModal } from './components/Upload/FileUploadModal';
import { AICompanion } from './components/AI/AICompanion';
import { AIModelProvider } from './components/AI/PredictiveAnalytics/AIModelProvider';
import { useUser } from './contexts/UserContext';
export function App() {
  const {
    user,
    getEffectiveRole
  } = useUser();
  const [activeModule, setActiveModule] = useState('dashboard');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showAICompanion, setShowAICompanion] = useState(true); // Auto-show the AI companion
  
  const renderActiveModule = () => {
    // Use the effective role (which considers view switching for owners)
    const persona = getEffectiveRole();
    switch (activeModule) {
      case 'dashboard':
        return <DashboardHome persona={persona} onNavigate={setActiveModule} />;
      case 'accounting':
        return <AccountingModule persona={persona} />;
      case 'compliance':
        return <ComplianceModule persona={persona} />;
      case 'tax':
        return <TaxFilingModule persona={persona} />;
      case 'fraud':
        return <FraudMonitoringModule persona={persona} />;
      case 'predictive':
        return <PredictiveAnalyticsDashboard persona={persona} />;
      default:
        return <DashboardHome persona={persona} />;
    }
  };
  
  return <AIModelProvider>
      <div className="flex h-screen w-full bg-gray-50">
        <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} userRole={getEffectiveRole()} />
        <div className="flex flex-col flex-1 overflow-hidden">
          <Header onUploadClick={() => setShowUploadModal(true)} onAICompanionClick={() => setShowAICompanion(!showAICompanion)} />
          <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6">
            {renderActiveModule()}
          </main>
        </div>
        {showUploadModal && <FileUploadModal onClose={() => setShowUploadModal(false)} />}
        <AICompanion visible={showAICompanion} onToggleVisibility={() => setShowAICompanion(!showAICompanion)} />
      </div>
    </AIModelProvider>;
}