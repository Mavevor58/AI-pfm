import React, { useMemo, useState, createElement } from 'react';
import { ComplianceThermometer } from '../../Charts/ComplianceThermometer';
import { AIInsightPanel } from '../../AI/AIInsightPanel';
import { ClipboardCheckIcon, AlertCircleIcon, CalendarIcon, CheckIcon, FileTextIcon, DownloadIcon, XIcon, ExternalLinkIcon, ChevronRightIcon } from 'lucide-react';
import { useData } from '../../../contexts/DataContext';
import { jsPDF } from 'jspdf';
interface ComplianceModuleProps {
  persona: string;
}
export const ComplianceModule: React.FC<ComplianceModuleProps> = ({
  persona
}) => {
  const {
    transactions,
    isDataLoaded,
    dateRange,
    currency
  } = useData();
  const [showUrgentTasksModal, setShowUrgentTasksModal] = useState(false);
  const [showTaskDetailsModal, setShowTaskDetailsModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [exportFormat, setExportFormat] = useState<'pdf' | 'csv'>('pdf');
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [taskProgressUpdates, setTaskProgressUpdates] = useState<Record<string, number>>({});
  // Calculate compliance metrics based on transaction data
  const complianceMetrics = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    // In a real application, you would calculate these metrics based on transaction data
    // For this demo, we'll generate some metrics based on the transaction data
    // Count flagged transactions as compliance issues
    const flaggedTransactions = transactions.filter(t => t.status === 'flagged').length;
    // Calculate compliance percentage (inverse of flagged transaction percentage)
    const totalTransactions = transactions.length;
    const flaggedPercentage = flaggedTransactions / totalTransactions * 100;
    const complianceStatus = Math.min(100, Math.max(0, Math.round(100 - flaggedPercentage * 5)));
    // Calculate pending tasks based on transaction volume
    const pendingTasks = Math.max(1, Math.round(totalTransactions / 20));
    // Calculate urgent tasks based on flagged transactions
    const urgentTasks = Math.max(1, flaggedTransactions);
    // Calculate next deadline (use current date + 15 days for demo)
    const nextDeadlineDate = new Date();
    nextDeadlineDate.setDate(nextDeadlineDate.getDate() + 15);
    const nextDeadline = nextDeadlineDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    // Calculate days remaining
    const daysRemaining = 15;
    // Generate a list of urgent compliance tasks
    const urgentTasksList = [{
      id: 'task-1',
      title: 'Quarterly Tax Filing',
      description: 'Federal and state quarterly estimated tax payments for Q2.',
      dueDate: nextDeadlineDate.toLocaleDateString(),
      daysRemaining: daysRemaining,
      status: 'urgent',
      progress: 75,
      module: 'tax',
      assignedTo: 'John Smith (Accountant)'
    }, {
      id: 'task-2',
      title: 'Annual Business License Renewal',
      description: 'City business license renewal and fee payment.',
      dueDate: new Date(new Date().setDate(new Date().getDate() + 45)).toLocaleDateString(),
      daysRemaining: 45,
      status: 'upcoming',
      progress: 50,
      module: 'compliance',
      assignedTo: 'Sarah Johnson (Operations)'
    }, {
      id: 'task-3',
      title: 'Payroll Tax Reconciliation',
      description: 'Reconcile payroll tax payments with quarterly filings.',
      dueDate: new Date(new Date().setDate(new Date().getDate() + 10)).toLocaleDateString(),
      daysRemaining: 10,
      status: 'urgent',
      progress: 30,
      module: 'accounting',
      assignedTo: 'Michael Davis (Finance)'
    }];
    // Generate additional urgent tasks based on flagged transactions
    if (flaggedTransactions > 1) {
      urgentTasksList.push({
        id: 'task-4',
        title: 'Review Flagged Transactions',
        description: `Review ${flaggedTransactions} transactions flagged for potential compliance issues.`,
        dueDate: new Date(new Date().setDate(new Date().getDate() + 5)).toLocaleDateString(),
        daysRemaining: 5,
        status: 'urgent',
        progress: 0,
        module: 'fraud',
        assignedTo: 'Emily Wilson (Compliance)'
      });
    }
    if (totalTransactions > 50) {
      urgentTasksList.push({
        id: 'task-5',
        title: 'Sales Tax Compliance Review',
        description: 'Ensure all sales transactions have proper tax documentation.',
        dueDate: new Date(new Date().setDate(new Date().getDate() + 20)).toLocaleDateString(),
        daysRemaining: 20,
        status: 'upcoming',
        progress: 25,
        module: 'tax',
        assignedTo: 'Robert Chen (Tax Specialist)'
      });
    }
    return {
      complianceStatus,
      pendingTasks,
      urgentTasks,
      nextDeadline,
      nextDeadlineTask: 'Quarterly Tax Filing',
      daysRemaining,
      urgentTasksList
    };
  }, [transactions, isDataLoaded]);
  // Generate compliance checklist data
  const complianceChecklist = useMemo(() => {
    if (!complianceMetrics) return null;
    return [{
      id: 'checklist-1',
      title: 'Employee I-9 Verification',
      description: 'All employee I-9 forms verified and stored',
      status: 'completed',
      completedDate: new Date(new Date().setDate(new Date().getDate() - 30)).toLocaleDateString(),
      module: 'hr',
      documentLink: '/documents/i9-verification',
      responsibleParty: 'HR Department'
    }, {
      id: 'checklist-2',
      title: 'Payroll Tax Deposits',
      description: 'Federal and state payroll tax deposits made on time',
      status: 'completed',
      completedDate: new Date(new Date().setDate(new Date().getDate() - 15)).toLocaleDateString(),
      module: 'accounting',
      documentLink: '/documents/payroll-tax',
      responsibleParty: 'Finance Department'
    }, {
      id: 'checklist-3',
      title: 'Quarterly Tax Filing',
      description: 'Q2 estimated tax payments for federal and state',
      status: 'pending',
      dueDate: new Date(new Date().setDate(new Date().getDate() + complianceMetrics.daysRemaining)).toLocaleDateString(),
      daysRemaining: complianceMetrics.daysRemaining,
      module: 'tax',
      documentLink: '/documents/quarterly-tax',
      responsibleParty: 'Tax Department'
    }, {
      id: 'checklist-4',
      title: 'Annual Privacy Policy Review',
      description: 'Review and update customer privacy policies',
      status: 'pending',
      dueDate: new Date(new Date().setDate(new Date().getDate() + 60)).toLocaleDateString(),
      daysRemaining: 60,
      module: 'legal',
      documentLink: '/documents/privacy-policy',
      responsibleParty: 'Legal Department'
    }];
  }, [complianceMetrics]);
  // Export compliance checklist as PDF
  const exportChecklistPDF = () => {
    if (!isDataLoaded || !complianceMetrics || !complianceChecklist) {
      alert('Please upload data before exporting a checklist');
      return;
    }
    try {
      const doc = new jsPDF();
      // Add title
      doc.setFontSize(18);
      doc.text('Compliance Checklist', 14, 22);
      // Add date and period
      doc.setFontSize(11);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      doc.text(`Date Range: ${dateRange}`, 14, 36);
      // Add summary section
      doc.setFontSize(14);
      doc.text('Compliance Summary', 14, 45);
      doc.setFontSize(10);
      doc.text(`Overall Compliance Status: ${complianceMetrics.complianceStatus}%`, 14, 52);
      doc.text(`Pending Tasks: ${complianceMetrics.pendingTasks}`, 14, 58);
      doc.text(`Urgent Tasks: ${complianceMetrics.urgentTasks}`, 14, 64);
      doc.text(`Next Deadline: ${complianceMetrics.nextDeadline} (${complianceMetrics.nextDeadlineTask})`, 14, 70);
      // Add checklist section
      doc.setFontSize(14);
      doc.text('Compliance Checklist Items', 14, 80);
      // Table headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      const headers = ['Item', 'Status', 'Due Date', 'Responsible Party'];
      const columnWidths = [80, 30, 40, 40];
      const startY = 85;
      const lineHeight = 10;
      // Draw headers
      let xPos = 14;
      headers.forEach((header, index) => {
        doc.text(header, xPos, startY);
        xPos += columnWidths[index];
      });
      // Draw line under headers
      doc.setLineWidth(0.1);
      doc.line(14, startY + 1, 196, startY + 1);
      // Draw checklist items
      doc.setFont('helvetica', 'normal');
      let yPos = startY + lineHeight;
      complianceChecklist.forEach(item => {
        if (yPos > 270) {
          // Add new page if we run out of space
          doc.addPage();
          yPos = 20;
        }
        // Item title and description
        xPos = 14;
        doc.setFont('helvetica', 'bold');
        doc.text(item.title, xPos, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(item.description, xPos, yPos + 5);
        xPos += columnWidths[0];
        // Status
        if (item.status === 'completed') {
          doc.setTextColor(0, 128, 0); // Green color
          doc.text('Completed', xPos, yPos);
          doc.setTextColor(0, 0, 0); // Reset to black
        } else {
          doc.setTextColor(255, 140, 0); // Orange color
          doc.text('Pending', xPos, yPos);
          doc.setTextColor(0, 0, 0); // Reset to black
        }
        xPos += columnWidths[1];
        // Due date
        if (item.status === 'completed') {
          doc.text(`Completed: ${item.completedDate}`, xPos, yPos);
        } else {
          doc.text(`Due: ${item.dueDate}`, xPos, yPos);
          doc.text(`(${item.daysRemaining} days)`, xPos, yPos + 5);
        }
        xPos += columnWidths[2];
        // Responsible party
        doc.text(item.responsibleParty, xPos, yPos);
        yPos += lineHeight + 5;
      });
      // Add urgent tasks section
      doc.setFontSize(14);
      doc.text('Urgent Tasks', 14, Math.min(yPos + 10, 260));
      yPos = Math.min(yPos + 20, 270);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      complianceMetrics.urgentTasksList.filter(task => task.status === 'urgent').forEach((task, index) => {
        if (yPos > 270) {
          // Add new page if we run out of space
          doc.addPage();
          yPos = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(`${index + 1}. ${task.title}`, 14, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(`Due: ${task.dueDate} (${task.daysRemaining} days remaining)`, 14, yPos + 5);
        doc.text(`Progress: ${task.progress}% complete`, 14, yPos + 10);
        doc.text(`Assigned to: ${task.assignedTo}`, 14, yPos + 15);
        yPos += 25;
      });
      // Save document
      doc.save('compliance_checklist.pdf');
    } catch (error) {
      console.error('Error exporting checklist:', error);
      alert('Failed to export checklist. Please try again.');
    }
  };
  // Export compliance checklist as CSV
  const exportChecklistCSV = () => {
    if (!isDataLoaded || !complianceMetrics || !complianceChecklist) {
      alert('Please upload data before exporting a checklist');
      return;
    }
    try {
      // Define headers
      const headers = ['ID', 'Title', 'Description', 'Status', 'Due Date', 'Days Remaining', 'Completed Date', 'Module', 'Responsible Party'];
      // Create header row
      let csv = headers.join(',') + '\n';
      // Add checklist data rows
      complianceChecklist.forEach(item => {
        const row = [item.id, `"${item.title}"`, `"${item.description}"`, item.status, item.status === 'pending' ? item.dueDate : '', item.status === 'pending' ? item.daysRemaining : '', item.status === 'completed' ? item.completedDate : '', item.module, `"${item.responsibleParty}"`];
        csv += row.join(',') + '\n';
      });
      // Add a separator
      csv += '\n"URGENT TASKS"\n\n';
      // Add urgent tasks data
      const taskHeaders = ['ID', 'Title', 'Description', 'Due Date', 'Days Remaining', 'Status', 'Progress', 'Module', 'Assigned To'];
      csv += taskHeaders.join(',') + '\n';
      complianceMetrics.urgentTasksList.forEach(task => {
        const row = [task.id, `"${task.title}"`, `"${task.description}"`, task.dueDate, task.daysRemaining, task.status, task.progress, task.module, `"${task.assignedTo}"`];
        csv += row.join(',') + '\n';
      });
      // Create download
      const blob = new Blob([csv], {
        type: 'text/csv'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('hidden', '');
      a.setAttribute('href', url);
      a.setAttribute('download', 'compliance_checklist.csv');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export checklist. Please try again.');
    }
  };
  const handleExport = () => {
    if (exportFormat === 'pdf') {
      exportChecklistPDF();
    } else {
      exportChecklistCSV();
    }
    setShowExportOptions(false);
  };
  // Handle navigation to module
  const navigateToModule = (module: string) => {
    alert(`Navigating to ${module} module. This would link to the appropriate module in a full implementation.`);
  };
  // Handle navigation to document
  const navigateToDocument = (documentLink: string) => {
    alert(`Opening document: ${documentLink}. This would open the document in a full implementation.`);
  };

  // Handle opening task details
  const openTaskDetails = (task: any) => {
    // Use updated progress if available
    const taskWithUpdatedProgress = {
      ...task,
      progress: taskProgressUpdates[task.id] !== undefined ? taskProgressUpdates[task.id] : task.progress
    };
    setSelectedTask(taskWithUpdatedProgress);
    setShowTaskDetailsModal(true);
  };

  // Handle progress update
  const updateTaskProgress = (taskId: string, newProgress: number) => {
    // Update the local state for real-time reflection
    setTaskProgressUpdates(prev => ({
      ...prev,
      [taskId]: newProgress
    }));
    
    // In a real implementation, this would update the backend
    console.log(`Updating task ${taskId} progress to ${newProgress}%`);
    alert(`Task progress updated to ${newProgress}%. Changes reflected in real-time.`);
    
    // Close the modal after update
    setShowTaskDetailsModal(false);
  };
  return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Compliance</h1>
        <div className="flex space-x-2 relative">
          <button onClick={() => setShowExportOptions(!showExportOptions)} className="flex items-center px-3 py-1.5 text-sm bg-white border rounded hover:bg-gray-50">
            <FileTextIcon size={16} className="mr-2" />
            Export Checklist
          </button>
          {showExportOptions && <div className="absolute right-0 top-10 bg-white shadow-md rounded-md border p-3 z-10 w-48">
              <div className="mb-2">
                <label className="block text-sm font-medium mb-1">Format</label>
                <div className="flex space-x-3">
                  <label className="flex items-center text-sm">
                    <input type="radio" name="exportFormat" checked={exportFormat === 'pdf'} onChange={() => setExportFormat('pdf')} className="mr-1" />
                    PDF
                  </label>
                  <label className="flex items-center text-sm">
                    <input type="radio" name="exportFormat" checked={exportFormat === 'csv'} onChange={() => setExportFormat('csv')} className="mr-1" />
                    CSV
                  </label>
                </div>
              </div>
              <button onClick={handleExport} className="w-full flex items-center justify-center px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700">
                <DownloadIcon size={14} className="mr-1" />
                Download
              </button>
            </div>}
        </div>
      </div>
      {!complianceMetrics ? <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-center text-gray-400">
            Upload data to view compliance information
          </p>
        </div> : <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-indigo-100 rounded-full mr-3">
                  <ClipboardCheckIcon size={20} className="text-indigo-600" />
                </div>
                <h3 className="font-medium">Compliance Status</h3>
              </div>
              <div className="text-2xl font-bold">
                {complianceMetrics.complianceStatus}%
              </div>
              <div className="mt-1 text-sm text-gray-500">
                {complianceMetrics.pendingTasks} tasks pending
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
                <div className="bg-indigo-600 h-2 rounded-full" style={{
              width: `${complianceMetrics.complianceStatus}%`
            }}></div>
              </div>
            </div>
            <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-red-100 rounded-full mr-3">
                  <AlertCircleIcon size={20} className="text-red-600" />
                </div>
                <h3 className="font-medium">Urgent Tasks</h3>
              </div>
              <div className="text-2xl font-bold">
                {complianceMetrics.urgentTasks}
              </div>
              <div className="mt-1 text-sm text-red-500">
                Due within 30 days
              </div>
              <button onClick={() => setShowUrgentTasksModal(true)} className="mt-3 text-sm text-indigo-600 hover:text-indigo-800 flex items-center">
                View all urgent tasks
                <ChevronRightIcon size={14} className="ml-1" />
              </button>
            </div>
            <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-green-100 rounded-full mr-3">
                  <CalendarIcon size={20} className="text-green-600" />
                </div>
                <h3 className="font-medium">Next Deadline</h3>
              </div>
              <div className="text-2xl font-bold">
                {complianceMetrics.nextDeadline}
              </div>
              <div className="mt-1 text-sm text-gray-500">
                {complianceMetrics.nextDeadlineTask}
              </div>
              <div className="mt-3 text-sm text-amber-600">
                {complianceMetrics.daysRemaining} days remaining
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Compliance Status</h2>
              <ComplianceThermometer />
              {(persona === 'owner' || persona === 'accountant') && <AIInsightPanel insight="Quarterly tax filing deadline approaching in 18 days. All documentation is ready except for depreciation schedules. Schedule time with your accountant this week." />}
            </div>
            <div className="bg-white p-5 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">
                Upcoming Requirements
              </h2>
              <div className="space-y-4">
                <div className="border-l-4 border-red-500 pl-4 py-2">
                  <h3 className="font-medium">Quarterly Tax Filing</h3>
                  <p className="text-sm text-gray-500">
                    Due: {complianceMetrics.nextDeadline} (
                    {complianceMetrics.daysRemaining} days)
                  </p>
                  <p className="text-sm mt-1">
                    Federal and state quarterly estimated tax payments for Q2.
                  </p>
                  <div className="mt-2 flex items-center text-sm">
                    <span className="text-amber-600 font-medium">
                      Documentation: 75% complete
                    </span>
                  </div>
                  <button onClick={() => navigateToModule('tax')} className="mt-2 text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                    <ExternalLinkIcon size={12} className="mr-1" />
                    View in Tax Module
                  </button>
                </div>
                <div className="border-l-4 border-amber-500 pl-4 py-2">
                  <h3 className="font-medium">
                    Annual Business License Renewal
                  </h3>
                  <p className="text-sm text-gray-500">
                    Due: July 15, 2023 (45 days)
                  </p>
                  <p className="text-sm mt-1">
                    City business license renewal and fee payment.
                  </p>
                  <div className="mt-2 flex items-center text-sm">
                    <span className="text-amber-600 font-medium">
                      Documentation: 50% complete
                    </span>
                  </div>
                  <button onClick={() => navigateToDocument('/documents/business-license')} className="mt-2 text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                    <ExternalLinkIcon size={12} className="mr-1" />
                    View License Documents
                  </button>
                </div>
                <div className="border-l-4 border-green-500 pl-4 py-2">
                  <h3 className="font-medium">Employee Benefits Review</h3>
                  <p className="text-sm text-gray-500">
                    Due: August 30, 2023 (72 days)
                  </p>
                  <p className="text-sm mt-1">
                    Annual review of employee benefits packages and compliance.
                  </p>
                  <div className="mt-2 flex items-center text-sm">
                    <span className="text-green-600 font-medium">
                      Documentation: 25% complete
                    </span>
                  </div>
                  <button onClick={() => navigateToModule('hr')} className="mt-2 text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                    <ExternalLinkIcon size={12} className="mr-1" />
                    View in HR Module
                  </button>
                </div>
                <div className="border-l-4 border-gray-300 pl-4 py-2">
                  <h3 className="font-medium">Annual Financial Audit</h3>
                  <p className="text-sm text-gray-500">
                    Due: December 15, 2023 (180 days)
                  </p>
                  <p className="text-sm mt-1">
                    End-of-year financial audit and reporting.
                  </p>
                  <div className="mt-2 flex items-center text-sm">
                    <span className="text-gray-600 font-medium">
                      Documentation: Not started
                    </span>
                  </div>
                  <button onClick={() => navigateToModule('accounting')} className="mt-2 text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                    <ExternalLinkIcon size={12} className="mr-1" />
                    View in Accounting Module
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-white p-5 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Compliance Checklist</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center mr-3">
                    <CheckIcon size={14} />
                  </div>
                  <div>
                    <h3 className="font-medium">Employee I-9 Verification</h3>
                    <p className="text-sm text-gray-500">
                      All employee I-9 forms verified and stored
                    </p>
                    <button onClick={() => navigateToDocument('/documents/i9-verification')} className="mt-1 text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                      <ExternalLinkIcon size={12} className="mr-1" />
                      View Verification Documents
                    </button>
                  </div>
                </div>
                <span className="text-sm text-green-600">Completed</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center mr-3">
                    <CheckIcon size={14} />
                  </div>
                  <div>
                    <h3 className="font-medium">Payroll Tax Deposits</h3>
                    <p className="text-sm text-gray-500">
                      Federal and state payroll tax deposits made on time
                    </p>
                    <button onClick={() => navigateToModule('accounting')} className="mt-1 text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                      <ExternalLinkIcon size={12} className="mr-1" />
                      View in Accounting Module
                    </button>
                  </div>
                </div>
                <span className="text-sm text-green-600">Completed</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => openTaskDetails(complianceChecklist.find(item => item.id === 'checklist-3'))}>
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mr-3">
                    <span className="text-xs font-medium">!</span>
                  </div>
                  <div>
                    <h3 className="font-medium">Quarterly Tax Filing</h3>
                    <p className="text-sm text-gray-500">
                      Q2 estimated tax payments for federal and state
                    </p>
                    <div className="mt-1 text-xs text-indigo-600 flex items-center">
                      <span>Click to view task details</span>
                      <ChevronRightIcon size={12} className="ml-1" />
                    </div>
                  </div>
                </div>
                <span className="text-sm text-amber-600">
                  Due in {complianceMetrics.daysRemaining} days
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => openTaskDetails(complianceChecklist.find(item => item.id === 'checklist-4'))}>
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-gray-100 text-gray-500 rounded-full flex items-center justify-center mr-3">
                    <span className="text-xs font-medium">-</span>
                  </div>
                  <div>
                    <h3 className="font-medium">
                      Annual Privacy Policy Review
                    </h3>
                    <p className="text-sm text-gray-500">
                      Review and update customer privacy policies
                    </p>
                    <div className="mt-1 text-xs text-indigo-600 flex items-center">
                      <span>Click to view task details</span>
                      <ChevronRightIcon size={12} className="ml-1" />
                    </div>
                  </div>
                </div>
                <span className="text-sm text-gray-500">Pending</span>
              </div>
            </div>
          </div>
          {/* Urgent Tasks Modal */}
          {showUrgentTasksModal && <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center border-b px-6 py-4">
                  <h2 className="text-xl font-semibold">
                    Urgent Compliance Tasks
                  </h2>
                  <button onClick={() => setShowUrgentTasksModal(false)} className="text-gray-500 hover:text-gray-700">
                    <XIcon size={20} />
                  </button>
                </div>
                <div className="p-6 overflow-y-auto flex-grow">
                  <div className="mb-4">
                    <p className="text-sm text-gray-500">
                      The following tasks require immediate attention due to
                      approaching deadlines or compliance risk.
                    </p>
                  </div>
                  <div className="space-y-6">
                    {complianceMetrics.urgentTasksList.map(task => {
                        const currentProgress = taskProgressUpdates[task.id] !== undefined ? taskProgressUpdates[task.id] : task.progress;
                        return <div key={task.id} className={`border-l-4 ${task.status === 'urgent' ? 'border-red-500' : 'border-amber-500'} p-4 bg-gray-50 rounded-r-lg`}>
                        <div className="flex justify-between">
                          <h3 className="font-medium text-lg">{task.title}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs ${task.status === 'urgent' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
                            {task.status === 'urgent' ? 'Urgent' : 'Upcoming'}
                          </span>
                        </div>
                        <p className="mt-2 text-gray-600">{task.description}</p>
                        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">Due Date</p>
                            <p className="font-medium">{task.dueDate}</p>
                            <p className="text-sm text-red-500">
                              {task.daysRemaining} days remaining
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Progress</p>
                            <div className="flex items-center mt-1">
                              <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                                <div className={`h-2 rounded-full transition-all duration-300 ${currentProgress < 30 ? 'bg-red-500' : currentProgress < 70 ? 'bg-amber-500' : 'bg-green-500'}`} style={{
                          width: `${currentProgress}%`
                        }}></div>
                              </div>
                              <span className="text-sm font-medium">
                                {currentProgress}%
                              </span>
                            </div>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Assigned To</p>
                            <p className="font-medium">{task.assignedTo}</p>
                          </div>
                        </div>
                        <div className="mt-4 flex justify-end space-x-3">
                          <button onClick={() => navigateToModule(task.module)} className="px-3 py-1.5 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50 flex items-center">
                            <ExternalLinkIcon size={14} className="mr-1.5" />
                            View in{' '}
                            {task.module.charAt(0).toUpperCase() + task.module.slice(1)}{' '}
                            Module
                          </button>
                          <button 
                            className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
                            onClick={() => openTaskDetails(task)}
                          >
                            Update Progress
                          </button>
                        </div>
                      </div>;
                    })}
                  </div>
                </div>
                <div className="border-t px-6 py-4 flex justify-end">
                  <button onClick={() => setShowUrgentTasksModal(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">
                    Close
                  </button>
                </div>
              </div>
            </div>}

          {/* Task Details Modal */}
          {showTaskDetailsModal && selectedTask && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center border-b px-6 py-4">
                  <h2 className="text-xl font-semibold">Task Details</h2>
                  <button 
                    onClick={() => setShowTaskDetailsModal(false)} 
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <XIcon size={20} />
                  </button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-grow">
                  <div className="space-y-6">
                    {/* Task Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{selectedTask.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">{selectedTask.description}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        selectedTask.status === 'urgent' 
                          ? 'bg-red-100 text-red-800' 
                          : selectedTask.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {selectedTask.status === 'urgent' ? 'Urgent' : 
                         selectedTask.status === 'completed' ? 'Completed' : 'Pending'}
                      </span>
                    </div>

                    {/* Task Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Task Information</h4>
                        <div className="space-y-3">
                          <div>
                            <p className="text-sm text-gray-500">Due Date</p>
                            <p className="font-medium">{selectedTask.dueDate}</p>
                            {selectedTask.daysRemaining && (
                              <p className="text-sm text-red-500">
                                {selectedTask.daysRemaining} days remaining
                              </p>
                            )}
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Module</p>
                            <p className="font-medium capitalize">{selectedTask.module}</p>
                          </div>
                          {selectedTask.assignedTo && (
                            <div>
                              <p className="text-sm text-gray-500">Assigned To</p>
                              <p className="font-medium">{selectedTask.assignedTo}</p>
                            </div>
                          )}
                          {selectedTask.responsibleParty && (
                            <div>
                              <p className="text-sm text-gray-500">Responsible Party</p>
                              <p className="font-medium">{selectedTask.responsibleParty}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Progress Tracking</h4>
                        <div className="space-y-4">
                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm text-gray-500">Current Progress</span>
                              <span className="text-sm font-medium">{selectedTask.progress || 0}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full ${
                                  (selectedTask.progress || 0) < 30 ? 'bg-red-500' : 
                                  (selectedTask.progress || 0) < 70 ? 'bg-amber-500' : 'bg-green-500'
                                }`} 
                                style={{ width: `${selectedTask.progress || 0}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Progress Update Form */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Update Progress
                            </label>
                            <div className="flex items-center space-x-3">
                              <input
                                type="range"
                                min="0"
                                max="100"
                                value={selectedTask.progress || 0}
                                onChange={(e) => {
                                  setSelectedTask({
                                    ...selectedTask,
                                    progress: parseInt(e.target.value)
                                  });
                                }}
                                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                              />
                              <span className="text-sm font-medium w-12">
                                {(selectedTask.progress || 0)}%
                              </span>
                            </div>
                            <div className="flex justify-between text-xs text-gray-500 mt-1">
                              <span>0%</span>
                              <span>50%</span>
                              <span>100%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Additional Details */}
                    {(selectedTask.documentLink || selectedTask.completedDate) && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Additional Information</h4>
                        <div className="space-y-2">
                          {selectedTask.documentLink && (
                            <div className="flex items-center">
                              <span className="text-sm text-gray-500 mr-2">Document:</span>
                              <button 
                                onClick={() => navigateToDocument(selectedTask.documentLink)}
                                className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center"
                              >
                                <ExternalLinkIcon size={14} className="mr-1" />
                                View Document
                              </button>
                            </div>
                          )}
                          {selectedTask.completedDate && (
                            <div>
                              <span className="text-sm text-gray-500">Completed on: </span>
                              <span className="text-sm font-medium">{selectedTask.completedDate}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t px-6 py-4 flex justify-between">
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => navigateToModule(selectedTask.module)}
                      className="px-4 py-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <ExternalLinkIcon size={16} className="mr-2" />
                      View in {selectedTask.module.charAt(0).toUpperCase() + selectedTask.module.slice(1)} Module
                    </button>
                  </div>
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => setShowTaskDetailsModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => updateTaskProgress(selectedTask.id, selectedTask.progress || 0)}
                      className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
                    >
                      Save Progress
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>}
    </div>;
};