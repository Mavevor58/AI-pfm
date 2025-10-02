import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { useData } from '../../contexts/DataContext';
export const ComplianceThermometer: React.FC = () => {
  const {
    transactions,
    isDataLoaded
  } = useData();
  // Calculate compliance data based on transactions
  const complianceData = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    // In a real app, we would calculate these values from actual compliance data
    // For this demo, we'll base it on the transaction data
    // Calculate compliance percentage based on flagged transactions
    const flaggedTransactions = transactions.filter(t => t.status === 'flagged').length;
    const totalTransactions = transactions.length;
    const flaggedPercentage = totalTransactions > 0 ? flaggedTransactions / totalTransactions * 100 : 0;
    // Higher compliance = fewer flagged transactions
    const compliancePercentage = Math.min(100, Math.max(0, Math.round(100 - flaggedPercentage * 5)));
    // Calculate data for pie chart
    const data = [{
      name: 'Completed',
      value: compliancePercentage
    }, {
      name: 'Pending',
      value: 100 - compliancePercentage
    }];
    // Generate upcoming deadlines
    const now = new Date();
    const deadlines = [{
      name: 'Quarterly Tax Filing',
      daysRemaining: 18,
      status: 'urgent' // red
    }, {
      name: 'Annual Business License Renewal',
      daysRemaining: 45,
      status: 'warning' // amber
    }, {
      name: 'Employee Benefits Review',
      daysRemaining: 72,
      status: 'ok' // green
    }];
    return {
      data,
      deadlines,
      compliancePercentage
    };
  }, [transactions, isDataLoaded]);
  const COLORS = ['#4f46e5', '#e5e7eb'];
  if (!complianceData) {
    return <div className="flex items-center justify-center h-48">
        <p className="text-gray-400">Upload data to view compliance metrics</p>
      </div>;
  }
  return <div className="flex items-center">
      <div className="w-1/3 h-64 flex flex-col items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={complianceData.data} cx="50%" cy="50%" startAngle={180} endAngle={0} innerRadius={60} outerRadius={80} paddingAngle={0} dataKey="value" cornerRadius={0}
          // Set these to ensure a complete semi-circle
          blendStroke stroke="none">
              {complianceData.data.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
            </Pie>
            <Legend verticalAlign="bottom" height={36} formatter={value => <span style={{
            color: '#000000'
          }}>
                  {value}
                </span>} />
          </PieChart>
        </ResponsiveContainer>
        {/* Add percentage text in the middle of the gauge */}
        <div className="relative -mt-36 mb-20 text-center">
          <div className="text-3xl font-bold text-indigo-600">
            {complianceData.compliancePercentage}%
          </div>
          <div className="text-sm text-gray-500">Compliance</div>
        </div>
      </div>
      <div className="w-2/3 pl-6">
        <h3 className="font-medium">Upcoming Deadlines</h3>
        <ul className="mt-2 space-y-3">
          {complianceData.deadlines.map((deadline, index) => <li key={index} className="flex items-center">
              <span className={`w-3 h-3 rounded-full mr-2 ${deadline.status === 'urgent' ? 'bg-red-500' : deadline.status === 'warning' ? 'bg-amber-500' : 'bg-green-500'}`}></span>
              <div>
                <p className="font-medium">{deadline.name}</p>
                <p className="text-sm text-gray-500">
                  Due in {deadline.daysRemaining} days
                </p>
              </div>
            </li>)}
        </ul>
      </div>
    </div>;
};