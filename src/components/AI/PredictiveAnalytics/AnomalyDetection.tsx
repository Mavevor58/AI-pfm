import React, { useEffect, useState } from 'react';
import { useAIModel } from './AIModelProvider';
import { AlertTriangleIcon, CheckCircleIcon, SearchIcon } from 'lucide-react';
import { useData } from '../../../contexts/DataContext';
interface AnomalyDetectionProps {
  persona?: string;
}
export const AnomalyDetection: React.FC<AnomalyDetectionProps> = ({
  persona = 'owner'
}) => {
  const {
    anomalousTransactions
  } = useAIModel();
  const {
    currency
  } = useData();
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  // Memoize filtered transactions to prevent unnecessary recalculations
  const [filteredTransactions, setFilteredTransactions] = useState<any[]>([]);
  const [riskStats, setRiskStats] = useState({
    highRiskCount: 0,
    mediumRiskCount: 0,
    lowRiskCount: 0
  });
  // Update filtered transactions when inputs change
  useEffect(() => {
    if (!anomalousTransactions || anomalousTransactions.length === 0) {
      setFilteredTransactions([]);
      setRiskStats({
        highRiskCount: 0,
        mediumRiskCount: 0,
        lowRiskCount: 0
      });
      return;
    }
    // Calculate risk stats
    const highRiskCount = anomalousTransactions.filter(t => t.anomalyScore >= 70).length;
    const mediumRiskCount = anomalousTransactions.filter(t => t.anomalyScore >= 40 && t.anomalyScore < 70).length;
    const lowRiskCount = anomalousTransactions.filter(t => t.anomalyScore < 40).length;
    setRiskStats({
      highRiskCount,
      mediumRiskCount,
      lowRiskCount
    });
    // Filter transactions based on risk level and search term
    const filtered = anomalousTransactions.filter(transaction => {
      if (riskFilter === 'all') return true;
      if (riskFilter === 'high') return transaction.anomalyScore >= 70;
      if (riskFilter === 'medium') return transaction.anomalyScore >= 40 && transaction.anomalyScore < 70;
      return transaction.anomalyScore < 40;
    }).filter(transaction => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return transaction.description.toLowerCase().includes(searchLower) || transaction.category.toLowerCase().includes(searchLower) || transaction.vendor && transaction.vendor.toLowerCase().includes(searchLower) || transaction.anomalyReason.toLowerCase().includes(searchLower);
    });
    setFilteredTransactions(filtered);
  }, [anomalousTransactions, riskFilter, searchTerm]);
  // Get persona-specific risk labels
  const getRiskLabel = (score: number) => {
    if (persona === 'auditor') {
      return score >= 70 ? 'Critical Control Failure' : score >= 40 ? 'Control Deficiency' : 'Minor Exception';
    } else {
      return score >= 70 ? 'High Risk' : score >= 40 ? 'Medium Risk' : 'Low Risk';
    }
  };
  if (!anomalousTransactions || anomalousTransactions.length === 0) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">Upload data to view anomaly detection</p>
      </div>;
  }
  return <div>
      <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 border rounded-lg">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-full mr-3">
              <AlertTriangleIcon size={16} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">High Risk Anomalies</p>
              <p className="text-xl font-semibold">{riskStats.highRiskCount}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 border rounded-lg">
          <div className="flex items-center">
            <div className="p-2 bg-amber-100 rounded-full mr-3">
              <AlertTriangleIcon size={16} className="text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Medium Risk Anomalies</p>
              <p className="text-xl font-semibold">
                {riskStats.mediumRiskCount}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 border rounded-lg">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-full mr-3">
              <AlertTriangleIcon size={16} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Low Risk Anomalies</p>
              <p className="text-xl font-semibold">{riskStats.lowRiskCount}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center">
          <span className="text-sm font-medium text-gray-700 mr-2">
            Risk Level:
          </span>
          <select value={riskFilter} onChange={e => setRiskFilter(e.target.value)} className="border rounded px-2 py-1 text-sm">
            <option value="all">All Risks</option>
            <option value="high">High Risk Only</option>
            <option value="medium">Medium Risk Only</option>
            <option value="low">Low Risk Only</option>
          </select>
        </div>
        <div className="relative w-full sm:w-auto">
          <input type="text" placeholder="Search anomalies..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-8 pr-4 py-1 border rounded text-sm w-full sm:w-64" />
          <SearchIcon size={16} className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {persona === 'auditor' ? 'Risk Level' : 'Risk Score'}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Reason
              </th>
              {persona === 'auditor' && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredTransactions.map(transaction => <tr key={transaction.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${transaction.anomalyScore >= 70 ? 'bg-red-100 text-red-800' : transaction.anomalyScore >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                    {persona === 'auditor' ? getRiskLabel(transaction.anomalyScore) : `${transaction.anomalyScore}/100`}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(transaction.date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {transaction.description}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                    {transaction.amount >= 0 ? `${currency}` : `-${currency}`}
                    {Math.abs(transaction.amount).toLocaleString()}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 max-w-xs truncate">
                  {transaction.anomalyReason}
                </td>
                {persona === 'auditor' && <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <select className="border rounded px-2 py-1 text-xs">
                      <option>Needs Review</option>
                      <option>Under Investigation</option>
                      <option>Verified</option>
                      <option>False Positive</option>
                    </select>
                  </td>}
              </tr>)}
          </tbody>
        </table>
      </div>
      {persona === 'auditor' && <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-gray-700 mb-2">Audit Trail</h3>
          <div className="space-y-3">
            <div className="flex items-start">
              <CheckCircleIcon size={16} className="text-green-500 mt-0.5 mr-2" />
              <div>
                <p className="text-sm font-medium">
                  Initial risk assessment completed
                </p>
                <p className="text-xs text-gray-500">
                  Today, 10:23 AM by System
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <CheckCircleIcon size={16} className="text-green-500 mt-0.5 mr-2" />
              <div>
                <p className="text-sm font-medium">
                  Anomaly detection algorithm executed
                </p>
                <p className="text-xs text-gray-500">
                  Today, 10:22 AM by System
                </p>
              </div>
            </div>
            <div className="flex items-start">
              <CheckCircleIcon size={16} className="text-green-500 mt-0.5 mr-2" />
              <div>
                <p className="text-sm font-medium">Transaction data loaded</p>
                <p className="text-xs text-gray-500">Today, 10:21 AM by User</p>
              </div>
            </div>
          </div>
        </div>}
      {/* Added explanation for risk scores */}
      <div className="mt-4 p-3 bg-gray-50 rounded text-sm text-gray-600">
        <p>
          <strong>Understanding Anomaly Detection:</strong>
        </p>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>
            <span className="text-red-600 font-medium">High Risk (70-100)</span>
            : Transactions that require immediate attention and investigation
          </li>
          <li>
            <span className="text-amber-600 font-medium">
              Medium Risk (40-69)
            </span>
            : Transactions with unusual patterns that should be reviewed
          </li>
          <li>
            <span className="text-blue-600 font-medium">Low Risk (0-39)</span>:
            Minor anomalies that may require monitoring but are less concerning
          </li>
          <li>
            Risk scores are calculated based on statistical deviations from
            normal transaction patterns
          </li>
          <li>
            Negative amounts represent expenses or outflows, while positive
            amounts represent income or inflows
          </li>
        </ul>
      </div>
    </div>;
};