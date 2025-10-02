import React, { useMemo, useState } from 'react';
import { TaxAIInsights } from './TaxAIInsights';
import { FileTextIcon, CalendarIcon, TrendingUpIcon, DownloadIcon, AlertCircleIcon, CheckIcon, InfoIcon, XIcon, EyeIcon, LockIcon } from 'lucide-react';
import { useData } from '../../../contexts/DataContext';
import { jsPDF } from 'jspdf';
interface TaxFilingModuleProps {
  persona: string;
}
interface TaxYearData {
  year: number;
  estimatedTaxLiability: number;
  nextFilingDeadline: string;
  daysRemaining: number;
  potentialDeductions: number;
  deductionsCount: number;
  adjustedGrossIncome: number;
  totalDeductions: number;
  taxableIncome: number;
  annualTaxEstimate: number;
  quarterlyPayment: number;
  taxForms: TaxForm[];
}
interface TaxForm {
  id: string;
  name: string;
  description: string;
  dueDate: string;
  status: 'not_started' | 'in_progress' | 'ready_for_review' | 'submitted' | 'accepted';
  url: string;
}
export const TaxFilingModule: React.FC<TaxFilingModuleProps> = ({
  persona
}) => {
  const {
    transactions,
    isDataLoaded
  } = useData();
  const [selectedYear, setSelectedYear] = useState<string>('2023');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [currentForm, setCurrentForm] = useState<TaxForm | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [submittedTo, setSubmittedTo] = useState<'internal' | 'external' | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [selectedSubmissionMethod, setSelectedSubmissionMethod] = useState<'electronic' | 'paper'>('electronic');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'eftps' | 'check'>('eftps');
  const [showElectronicWorkflow, setShowElectronicWorkflow] = useState(false);
  const [electronicWorkflowStep, setElectronicWorkflowStep] = useState(1);
  // Generate tax data for different years
  const taxYearsData = useMemo(() => {
    const years: Record<string, TaxYearData> = {
      '2021': {
        year: 2021,
        estimatedTaxLiability: 14250,
        nextFilingDeadline: 'April 15, 2022',
        daysRemaining: 0,
        potentialDeductions: 7520,
        deductionsCount: 8,
        adjustedGrossIncome: 385000,
        totalDeductions: 75200,
        taxableIncome: 309800,
        annualTaxEstimate: 57000,
        quarterlyPayment: 14250,
        taxForms: [{
          id: 'form-1040-2021',
          name: 'Form 1040: U.S. Individual Income Tax Return',
          description: 'Annual federal income tax return for 2021',
          dueDate: 'April 15, 2022',
          status: 'submitted',
          url: '/tax-forms/1040-2021.pdf'
        }, {
          id: 'form-1040es-2021-q4',
          name: 'Form 1040-ES: Estimated Tax for Individuals (Q4)',
          description: 'Q4 estimated tax payment for 2021',
          dueDate: 'January 15, 2022',
          status: 'submitted',
          url: '/tax-forms/1040es-2021-q4.pdf'
        }]
      },
      '2022': {
        year: 2022,
        estimatedTaxLiability: 16800,
        nextFilingDeadline: 'April 15, 2023',
        daysRemaining: 0,
        potentialDeductions: 8950,
        deductionsCount: 10,
        adjustedGrossIncome: 412000,
        totalDeductions: 82400,
        taxableIncome: 329600,
        annualTaxEstimate: 67200,
        quarterlyPayment: 16800,
        taxForms: [{
          id: 'form-1040-2022',
          name: 'Form 1040: U.S. Individual Income Tax Return',
          description: 'Annual federal income tax return for 2022',
          dueDate: 'April 15, 2023',
          status: 'submitted',
          url: '/tax-forms/1040-2022.pdf'
        }, {
          id: 'form-1040es-2022-q4',
          name: 'Form 1040-ES: Estimated Tax for Individuals (Q4)',
          description: 'Q4 estimated tax payment for 2022',
          dueDate: 'January 15, 2023',
          status: 'submitted',
          url: '/tax-forms/1040es-2022-q4.pdf'
        }]
      },
      '2023': {
        year: 2023,
        estimatedTaxLiability: 0,
        nextFilingDeadline: '',
        daysRemaining: 0,
        potentialDeductions: 0,
        deductionsCount: 0,
        adjustedGrossIncome: 0,
        totalDeductions: 0,
        taxableIncome: 0,
        annualTaxEstimate: 0,
        quarterlyPayment: 0,
        taxForms: []
      }
    };
    return years;
  }, []);
  // Calculate tax metrics based on transaction data for the current year (2023)
  const taxMetrics = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      // If no data is loaded, return the default values for the selected year
      return taxYearsData[selectedYear];
    }
    // For 2023, calculate based on transaction data
    if (selectedYear === '2023') {
      // Calculate total revenue and expenses
      let totalRevenue = 0;
      let totalExpenses = 0;
      transactions.forEach(transaction => {
        if (transaction.type === 'revenue') {
          totalRevenue += transaction.amount;
        } else if (['expense', 'tax', 'payroll'].includes(transaction.type)) {
          totalExpenses += Math.abs(transaction.amount);
        }
      });
      // Calculate estimated tax liability (simplified for demo)
      const profit = totalRevenue - totalExpenses;
      const estimatedTaxLiability = Math.round(profit * 0.25); // Simplified 25% tax rate
      // Calculate next filing deadline (use current date + 15 days for demo)
      const nextDeadlineDate = new Date();
      nextDeadlineDate.setDate(nextDeadlineDate.getDate() + 15);
      const nextFilingDeadline = nextDeadlineDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      // Calculate days remaining
      const daysRemaining = 15;
      // Calculate potential deductions (simplified for demo)
      const potentialDeductions = Math.round(totalExpenses * 0.15); // Assume 15% additional deductions possible
      // Count potential deduction categories
      const deductionsCount = Math.min(12, Math.max(3, Math.floor(transactions.length / 15)));
      // Generate tax forms for 2023
      const taxForms: TaxForm[] = [{
        id: 'form-1040es-2023-q2',
        name: 'Form 1040-ES: Estimated Tax for Individuals (Q2)',
        description: 'Q2 estimated tax payment for 2023',
        dueDate: nextFilingDeadline,
        status: 'ready_for_review',
        url: '/tax-forms/1040es-2023-q2.pdf'
      }, {
        id: 'form-1040es-2023-q3',
        name: 'Form 1040-ES: Estimated Tax for Individuals (Q3)',
        description: 'Q3 estimated tax payment for 2023',
        dueDate: 'September 15, 2023',
        status: 'not_started',
        url: '/tax-forms/1040es-2023-q3.pdf'
      }, {
        id: 'form-1040es-2023-q4',
        name: 'Form 1040-ES: Estimated Tax for Individuals (Q4)',
        description: 'Q4 estimated tax payment for 2023',
        dueDate: 'January 15, 2024',
        status: 'not_started',
        url: '/tax-forms/1040es-2023-q4.pdf'
      }, {
        id: 'form-1040-2023',
        name: 'Form 1040: U.S. Individual Income Tax Return',
        description: 'Annual federal income tax return for 2023',
        dueDate: 'April 15, 2024',
        status: 'not_started',
        url: '/tax-forms/1040-2023.pdf'
      }];
      return {
        year: 2023,
        estimatedTaxLiability,
        nextFilingDeadline,
        daysRemaining,
        potentialDeductions,
        deductionsCount,
        adjustedGrossIncome: totalRevenue,
        totalDeductions: totalExpenses,
        taxableIncome: profit,
        annualTaxEstimate: estimatedTaxLiability * 4,
        quarterlyPayment: estimatedTaxLiability,
        taxForms
      };
    } else {
      // For previous years, return the pre-defined data
      return taxYearsData[selectedYear];
    }
  }, [transactions, isDataLoaded, selectedYear, taxYearsData]);
  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedYear(e.target.value);
  };
  const openFormViewer = (form: TaxForm) => {
    setCurrentForm(form);
    setShowFormModal(true);
  };
  const exportTaxFormPDF = () => {
    if (!isDataLoaded && selectedYear === '2023') {
      alert('Please upload data before exporting a tax form');
      return;
    }
    if (!taxMetrics) {
      alert('No tax data available for the selected year');
      return;
    }
    try {
      const doc = new jsPDF();
      // Add title
      doc.setFontSize(18);
      doc.text(`Tax Filing Report - ${selectedYear}`, 14, 22);
      // Add date
      doc.setFontSize(11);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      // Add form information
      doc.setFontSize(14);
      doc.text('Form 1040-ES: Estimated Tax for Individuals', 14, 40);
      // Add taxpayer information (placeholder)
      doc.setFontSize(12);
      doc.text('Taxpayer Information:', 14, 50);
      doc.setFontSize(10);
      doc.text('Name: Small Business LLC', 14, 58);
      doc.text('Tax ID: XX-XXX1234', 14, 64);
      doc.text('Address: 123 Business Ave, Enterprise, CA 90210', 14, 70);
      // Add line
      doc.setLineWidth(0.1);
      doc.line(14, 75, 196, 75);
      // Add tax calculation
      doc.setFontSize(12);
      doc.text('Tax Calculation:', 14, 85);
      doc.setFontSize(10);
      // Format numbers with commas
      const formatNumber = (num: number) => {
        return num.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
      };
      doc.text(`1. Adjusted Gross Income: $${formatNumber(taxMetrics.adjustedGrossIncome)}`, 20, 95);
      doc.text(`2. Deductions: $${formatNumber(taxMetrics.totalDeductions)}`, 20, 105);
      doc.text(`3. Taxable Income: $${formatNumber(taxMetrics.taxableIncome)}`, 20, 115);
      doc.text(`4. Estimated Annual Tax: $${formatNumber(taxMetrics.annualTaxEstimate)}`, 20, 125);
      doc.text(`5. Quarterly Payment Due: $${formatNumber(taxMetrics.quarterlyPayment)}`, 20, 135);
      if (selectedYear === '2023') {
        doc.text(`Payment Due Date: ${taxMetrics.nextFilingDeadline}`, 20, 145);
        doc.text(`Days Remaining: ${taxMetrics.daysRemaining}`, 20, 155);
      }
      // Add potential deductions section
      doc.setFontSize(12);
      doc.text('Potential Additional Deductions:', 14, 170);
      doc.setFontSize(10);
      doc.text(`Identified ${taxMetrics.deductionsCount} potential deductions worth $${formatNumber(taxMetrics.potentialDeductions)}`, 20, 180);
      // Add filing instructions
      doc.setFontSize(12);
      doc.text('Filing Instructions:', 14, 195);
      doc.setFontSize(10);
      doc.text('1. Review all calculations for accuracy', 20, 205);
      doc.text('2. Submit payment by the due date to avoid penalties', 20, 215);
      doc.text('3. Keep a copy of this form for your records', 20, 225);
      // Add footer
      doc.setFontSize(8);
      doc.text('This is not an official IRS form. For official tax filing, please use IRS forms.', 14, 260);
      doc.text(`Generated by FinBoard Tax Filing Module - ${new Date().toLocaleString()}`, 14, 268);
      // Save document
      doc.save(`tax_filing_${selectedYear}.pdf`);
    } catch (error) {
      console.error('Error exporting tax form:', error);
      alert('Failed to export tax form. Please try again.');
    }
  };
  const handleReviewSubmit = () => {
    if (selectedSubmissionMethod === 'electronic') {
      setShowElectronicWorkflow(true);
      setElectronicWorkflowStep(1);
    } else {
      setSubmissionStatus('submitting');
      // Simulate API call with timeout
      setTimeout(() => {
        setSubmissionStatus('success');
        setSubmittedTo(persona === 'accountant' ? 'external' : 'internal');
      }, 1500);
    }
  };

  const handleElectronicFilingStep = (step: number) => {
    setElectronicWorkflowStep(step);
  };

  const completeElectronicFiling = () => {
    setShowElectronicWorkflow(false);
    setSubmissionStatus('submitting');
    // Simulate API call with timeout
    setTimeout(() => {
      setSubmissionStatus('success');
      setSubmittedTo(persona === 'accountant' ? 'external' : 'internal');
    }, 1500);
  };

  const resetSubmissionState = () => {
    setSubmissionStatus('idle');
    setSelectedSubmissionMethod('electronic');
    setSelectedPaymentMethod('eftps');
    setShowElectronicWorkflow(false);
    setElectronicWorkflowStep(1);
  };
  // Determine if user can edit based on persona
  const canEdit = persona === 'owner' || persona === 'accountant';
  // Get status label and color based on form status
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'not_started':
        return {
          label: 'Not Started',
          color: 'bg-gray-100 text-gray-800'
        };
      case 'in_progress':
        return {
          label: 'In Progress',
          color: 'bg-blue-100 text-blue-800'
        };
      case 'ready_for_review':
        return {
          label: 'Ready for Review',
          color: 'bg-amber-100 text-amber-800'
        };
      case 'submitted':
        return {
          label: 'Submitted',
          color: 'bg-green-100 text-green-800'
        };
      case 'accepted':
        return {
          label: 'Accepted',
          color: 'bg-green-100 text-green-800'
        };
      default:
        return {
          label: status,
          color: 'bg-gray-100 text-gray-800'
        };
    }
  };
  return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Tax Filing</h1>
        <div className="flex space-x-2">
          <select className="border rounded px-3 py-1.5 text-sm bg-white" value={selectedYear} onChange={handleYearChange}>
            <option value="2023">2023 Tax Year</option>
            <option value="2022">2022 Tax Year</option>
            <option value="2021">2021 Tax Year</option>
          </select>
          <button onClick={exportTaxFormPDF} className="flex items-center px-3 py-1.5 text-sm bg-white border rounded hover:bg-gray-50">
            <FileTextIcon size={16} className="mr-2" />
            Export Tax Forms
          </button>
        </div>
      </div>
      {!taxMetrics ? <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-center text-gray-400">
            No tax data available for the selected year
          </p>
        </div> : <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-indigo-100 rounded-full mr-3">
                  <FileTextIcon size={20} className="text-indigo-600" />
                </div>
                <h3 className="font-medium">Estimated Tax Liability</h3>
              </div>
              <div className="text-2xl font-bold">
                ${taxMetrics.estimatedTaxLiability.toLocaleString()}
              </div>
              <div className="mt-1 text-sm text-gray-500">
                For{' '}
                {selectedYear === '2023' ? 'Q2 2023' : `${selectedYear} Tax Year`}
              </div>
            </div>
            <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-green-100 rounded-full mr-3">
                  <CalendarIcon size={20} className="text-green-600" />
                </div>
                <h3 className="font-medium">
                  {selectedYear === '2023' ? 'Next Filing Deadline' : 'Filing Deadline'}
                </h3>
              </div>
              <div className="text-2xl font-bold">
                {taxMetrics.nextFilingDeadline || 'Completed'}
              </div>
              {selectedYear === '2023' && taxMetrics.daysRemaining > 0 && <div className="mt-1 text-sm text-amber-600">
                  {taxMetrics.daysRemaining} days remaining
                </div>}
              {(selectedYear !== '2023' || taxMetrics.daysRemaining === 0) && <div className="mt-1 text-sm text-green-600">
                  All filings complete for this year
                </div>}
            </div>
            <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex items-center mb-3">
                <div className="p-2 bg-blue-100 rounded-full mr-3">
                  <TrendingUpIcon size={20} className="text-blue-600" />
                </div>
                <h3 className="font-medium">Potential Deductions</h3>
              </div>
              <div className="text-2xl font-bold">
                ${taxMetrics.potentialDeductions.toLocaleString()}
              </div>
              <div className="mt-1 text-sm text-green-600">
                {taxMetrics.deductionsCount} deductions identified
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">
                Tax Forms & Deadlines
              </h2>
              <div className="space-y-4">
                {taxMetrics.taxForms.length > 0 ? taxMetrics.taxForms.map(form => {
              const status = getStatusLabel(form.status);
              return <div key={form.id} className={`border-l-4 ${form.status === 'ready_for_review' ? 'border-red-500' : form.status === 'in_progress' ? 'border-amber-500' : form.status === 'submitted' || form.status === 'accepted' ? 'border-green-500' : 'border-gray-300'} pl-4 py-2`}>
                        <div className="flex justify-between items-start">
                          <h3 className="font-medium">{form.name}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs ${status.color}`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">
                          Due: {form.dueDate}
                        </p>
                        <p className="text-sm mt-1">{form.description}</p>
                        <div className="mt-2 flex items-center space-x-3">
                          <button onClick={() => openFormViewer(form)} className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center">
                            <EyeIcon size={12} className="mr-1" />
                            View Form
                          </button>
                          {form.status === 'ready_for_review' && selectedYear === '2023' && canEdit && <button onClick={() => setShowReviewModal(true)} className="text-xs text-green-600 hover:text-green-800 flex items-center">
                                <CheckIcon size={12} className="mr-1" />
                                Review & Submit
                              </button>}
                          {!canEdit && <div className="text-xs text-gray-500 flex items-center">
                              <LockIcon size={12} className="mr-1" />
                              View Only
                            </div>}
                        </div>
                      </div>;
            }) : <div className="text-center text-gray-500 py-4">
                    No tax forms available for this year
                  </div>}
              </div>
            </div>
            <TaxAIInsights 
              selectedYear={selectedYear}
              taxMetrics={taxMetrics}
              onInsightClick={(insight) => {
                console.log('Insight clicked:', insight);
                // Handle insight click - could open detailed view or navigate to relevant section
              }}
            />
          </div>
          {selectedYear === '2023' && <div className="bg-white p-5 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">
                Quarterly Tax Form Preview
              </h2>
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-gray-100 px-4 py-3 border-b">
                  <h3 className="font-medium">
                    Form 1040-ES: Estimated Tax for Individuals
                  </h3>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          1. Adjusted gross income
                        </label>
                        <input type="text" value={`$${taxMetrics.adjustedGrossIncome.toLocaleString()}`} readOnly className="w-full px-3 py-2 border rounded-md bg-gray-50" disabled={!canEdit} />
                      </div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          2. Deductions
                        </label>
                        <input type="text" value={`$${taxMetrics.totalDeductions.toLocaleString()}`} readOnly className="w-full px-3 py-2 border rounded-md bg-gray-50" disabled={!canEdit} />
                      </div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          3. Taxable income
                        </label>
                        <input type="text" value={`$${taxMetrics.taxableIncome.toLocaleString()}`} readOnly className="w-full px-3 py-2 border rounded-md bg-gray-50" disabled={!canEdit} />
                      </div>
                    </div>
                    <div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          4. Estimated tax
                        </label>
                        <input type="text" value={`$${taxMetrics.annualTaxEstimate.toLocaleString()}`} readOnly className="w-full px-3 py-2 border rounded-md bg-gray-50" disabled={!canEdit} />
                      </div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          5. Quarterly payment (25%)
                        </label>
                        <input type="text" value={`$${taxMetrics.quarterlyPayment.toLocaleString()}`} readOnly className="w-full px-3 py-2 border rounded-md bg-gray-50" disabled={!canEdit} />
                      </div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          6. Payment due date
                        </label>
                        <input type="text" value={taxMetrics.nextFilingDeadline} readOnly className="w-full px-3 py-2 border rounded-md bg-gray-50" disabled={!canEdit} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end space-x-3">
                    <button onClick={exportTaxFormPDF} className="px-4 py-2 text-sm bg-white border rounded-md hover:bg-gray-50 flex items-center">
                      <DownloadIcon size={14} className="mr-2" />
                      Download PDF
                    </button>
                    {canEdit && <div className="relative">
                        <button onClick={() => setShowReviewModal(true)} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center" onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>
                          Review & Submit
                        </button>
                        {showTooltip && <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-2 bg-gray-800 text-white text-xs rounded shadow-lg z-10">
                            {persona === 'accountant' ? 'Submit this form directly to tax authorities' : 'Submit this form to your accountant for review before filing'}
                            <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800 w-0 h-0"></div>
                          </div>}
                      </div>}
                    {!canEdit && <div className="px-4 py-2 text-sm bg-gray-100 text-gray-500 rounded-md flex items-center cursor-not-allowed">
                        <LockIcon size={14} className="mr-2" />
                        View Only (Auditor Access)
                      </div>}
                  </div>
                </div>
              </div>
            </div>}
          {/* Form Viewer Modal */}
          {showFormModal && currentForm && <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center border-b px-6 py-4">
                  <h2 className="text-xl font-semibold">{currentForm.name}</h2>
                  <button onClick={() => setShowFormModal(false)} className="text-gray-500 hover:text-gray-700">
                    <XIcon size={20} />
                  </button>
                </div>
                <div className="p-6 overflow-y-auto flex-grow">
                  <div className="mb-6 flex justify-between items-start">
                    <div>
                      <p className="text-sm text-gray-500">
                        {currentForm.description}
                      </p>
                      <p className="text-sm font-medium mt-1">
                        Due: {currentForm.dueDate}
                      </p>
                    </div>
                    {currentForm.status && <span className={`px-3 py-1 rounded-full text-xs ${getStatusLabel(currentForm.status).color}`}>
                        {getStatusLabel(currentForm.status).label}
                      </span>}
                  </div>
                  <div className="bg-gray-100 p-8 rounded-lg text-center">
                    <p className="text-gray-500">
                      Form preview would be displayed here in a real
                      implementation.
                    </p>
                    <p className="text-gray-500 mt-2">
                      This would typically be an embedded PDF or interactive
                      form.
                    </p>
                  </div>
                  <div className="mt-6">
                    <h3 className="font-medium text-gray-700 mb-2">
                      Form Instructions
                    </h3>
                    <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-600">
                      <li>
                        Review all information for accuracy before submitting
                      </li>
                      <li>Ensure all required fields are completed</li>
                      <li>Attach any supporting documentation as required</li>
                      <li>
                        Submit by the due date to avoid penalties and interest
                      </li>
                      <li>
                        Keep a copy of the submitted form for your records
                      </li>
                    </ol>
                  </div>
                </div>
                <div className="border-t px-6 py-4 flex justify-end space-x-3">
                  <button onClick={() => setShowFormModal(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">
                    Close
                  </button>
                  <button onClick={exportTaxFormPDF} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center">
                    <DownloadIcon size={16} className="mr-2" />
                    Download PDF
                  </button>
                </div>
              </div>
            </div>}
          {/* Review & Submit Modal */}
          {showReviewModal && <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center border-b px-6 py-4">
                  <h2 className="text-xl font-semibold">
                    Review & Submit Tax Form
                  </h2>
                  <button onClick={() => setShowReviewModal(false)} className="text-gray-500 hover:text-gray-700" disabled={submissionStatus === 'submitting'}>
                    <XIcon size={20} />
                  </button>
                </div>
                <div className="p-6 overflow-y-auto flex-grow">
                  {submissionStatus === 'idle' && <>
                      <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-md flex items-start">
                        <InfoIcon size={20} className="text-amber-500 mr-3 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-amber-800">
                            {persona === 'accountant' ? 'You are about to submit this tax form directly to tax authorities. Please review all information carefully before proceeding.' : 'You are about to submit this tax form to your accountant for review. They will verify the information before filing with tax authorities.'}
                          </p>
                          {persona === 'accountant' && <p className="text-sm text-amber-800 mt-2 font-medium">
                              This action cannot be undone after submission.
                            </p>}
                        </div>
                      </div>
                      <div className="mb-6">
                        <h3 className="font-medium text-gray-700 mb-3">
                          Form Summary
                        </h3>
                        <div className="bg-gray-50 p-4 rounded-md">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-gray-500">Form Type</p>
                              <p className="font-medium">
                                Form 1040-ES: Estimated Tax
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">
                                Tax Period
                              </p>
                              <p className="font-medium">Q2 2023</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Due Date</p>
                              <p className="font-medium">
                                {taxMetrics.nextFilingDeadline}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">
                                Payment Amount
                              </p>
                              <p className="font-medium">
                                ${taxMetrics.quarterlyPayment.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="mb-6">
                        <h3 className="font-medium text-gray-700 mb-3">
                          Verification Checklist
                        </h3>
                        <div className="space-y-3">
                          <div className="flex items-center">
                            <input type="checkbox" id="verify-income" className="mr-3" />
                            <label htmlFor="verify-income" className="text-sm">
                              I have verified that all income sources are
                              accurately reported
                            </label>
                          </div>
                          <div className="flex items-center">
                            <input type="checkbox" id="verify-deductions" className="mr-3" />
                            <label htmlFor="verify-deductions" className="text-sm">
                              I have verified that all deductions are legitimate
                              and properly documented
                            </label>
                          </div>
                          <div className="flex items-center">
                            <input type="checkbox" id="verify-calculation" className="mr-3" />
                            <label htmlFor="verify-calculation" className="text-sm">
                              I have verified that the tax calculation is
                              correct
                            </label>
                          </div>
                          <div className="flex items-center">
                            <input type="checkbox" id="verify-penalties" className="mr-3" />
                            <label htmlFor="verify-penalties" className="text-sm">
                              I understand that late filing may result in
                              penalties and interest
                            </label>
                          </div>
                        </div>
                      </div>
                      <div className="mb-6">
                        <h3 className="font-medium text-gray-700 mb-3">
                          Submission Method
                        </h3>
                        <div className="space-y-3">
                          <div className="flex items-center">
                            <input 
                              type="radio" 
                              id="submit-electronic" 
                              name="submission-method" 
                              className="mr-3" 
                              checked={selectedSubmissionMethod === 'electronic'}
                              onChange={() => setSelectedSubmissionMethod('electronic')}
                            />
                            <label htmlFor="submit-electronic" className="text-sm cursor-pointer">
                              Electronic Filing{' '}
                              {persona === 'accountant' ? '(Direct to IRS)' : '(Via Accountant)'}
                              <span className="text-blue-600 ml-1">• Recommended</span>
                            </label>
                          </div>
                          {persona === 'accountant' && (
                            <div className="flex items-center">
                              <input 
                                type="radio" 
                                id="submit-paper" 
                                name="submission-method" 
                                className="mr-3"
                                checked={selectedSubmissionMethod === 'paper'}
                                onChange={() => setSelectedSubmissionMethod('paper')}
                              />
                              <label htmlFor="submit-paper" className="text-sm cursor-pointer">
                                Paper Filing (Print and Mail)
                              </label>
                            </div>
                          )}
                          {selectedSubmissionMethod === 'electronic' && (
                            <div className="ml-6 p-3 bg-blue-50 border border-blue-200 rounded-md">
                              <p className="text-sm text-blue-800">
                                <strong>Electronic Filing Benefits:</strong>
                              </p>
                              <ul className="text-xs text-blue-700 mt-1 space-y-1">
                                <li>• Faster processing and confirmation</li>
                                <li>• Automatic error checking</li>
                                <li>• Secure transmission</li>
                                <li>• Electronic confirmation receipt</li>
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                      {persona === 'accountant' && selectedSubmissionMethod === 'electronic' && (
                        <div className="mb-6">
                          <h3 className="font-medium text-gray-700 mb-3">
                            Payment Method
                          </h3>
                          <div className="space-y-3">
                            <div className="flex items-center">
                              <input 
                                type="radio" 
                                id="payment-eftps" 
                                name="payment-method" 
                                className="mr-3"
                                checked={selectedPaymentMethod === 'eftps'}
                                onChange={() => setSelectedPaymentMethod('eftps')}
                              />
                              <label htmlFor="payment-eftps" className="text-sm cursor-pointer">
                                Electronic Funds Transfer Payment System (EFTPS)
                                <span className="text-blue-600 ml-1">• Recommended</span>
                              </label>
                            </div>
                            <div className="flex items-center">
                              <input 
                                type="radio" 
                                id="payment-check" 
                                name="payment-method" 
                                className="mr-3"
                                checked={selectedPaymentMethod === 'check'}
                                onChange={() => setSelectedPaymentMethod('check')}
                              />
                              <label htmlFor="payment-check" className="text-sm cursor-pointer">
                                Check or Money Order
                              </label>
                            </div>
                            {selectedPaymentMethod === 'eftps' && (
                              <div className="ml-6 p-3 bg-green-50 border border-green-200 rounded-md">
                                <p className="text-sm text-green-800">
                                  <strong>EFTPS Benefits:</strong>
                                </p>
                                <ul className="text-xs text-green-700 mt-1 space-y-1">
                                  <li>• Secure electronic payment</li>
                                  <li>• Immediate confirmation</li>
                                  <li>• No need for physical checks</li>
                                  <li>• Automatic payment tracking</li>
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </>}
                  {submissionStatus === 'submitting' && <div className="flex flex-col items-center justify-center py-10">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                      <p className="text-gray-600">
                        {persona === 'accountant' ? 'Submitting tax form to IRS...' : 'Submitting tax form to your accountant...'}
                      </p>
                    </div>}
                  {submissionStatus === 'success' && <div className="flex flex-col items-center justify-center py-10">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                        <CheckIcon size={32} className="text-green-600" />
                      </div>
                      <h3 className="text-xl font-medium text-gray-800 mb-2">
                        Submission Successful
                      </h3>
                      <p className="text-gray-600 mb-6 text-center">
                        {submittedTo === 'external' ? 'Your tax form has been successfully submitted to the IRS. You will receive a confirmation email shortly.' : 'Your tax form has been successfully submitted to your accountant for review. They will contact you if any additional information is needed.'}
                      </p>
                      <div className="bg-gray-50 p-4 rounded-md w-full max-w-md">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-500">
                              Submission ID
                            </span>
                            <span className="text-sm font-medium">
                              TX-
                              {Math.random().toString(36).substring(2, 10).toUpperCase()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-500">
                              Date & Time
                            </span>
                            <span className="text-sm font-medium">
                              {new Date().toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-500">
                              Status
                            </span>
                            <span className="text-sm font-medium text-green-600">
                              Submitted
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>}
                  {submissionStatus === 'error' && <div className="flex flex-col items-center justify-center py-10">
                      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                        <AlertCircleIcon size={32} className="text-red-600" />
                      </div>
                      <h3 className="text-xl font-medium text-gray-800 mb-2">
                        Submission Failed
                      </h3>
                      <p className="text-gray-600 mb-6 text-center">
                        There was an error submitting your tax form. Please try
                        again or contact support if the problem persists.
                      </p>
                      <button onClick={() => setSubmissionStatus('idle')} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                        Try Again
                      </button>
                    </div>}
                </div>
                <div className="border-t px-6 py-4 flex justify-end space-x-3">
                  {submissionStatus === 'idle' && <>
                      <button onClick={() => setShowReviewModal(false)} className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50">
                        Cancel
                      </button>
                      <button onClick={handleReviewSubmit} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                        {persona === 'accountant' ? 'Submit to IRS' : 'Submit to Accountant'}
                      </button>
                    </>}
                  {submissionStatus === 'success' && <button onClick={() => {
              setShowReviewModal(false);
              resetSubmissionState();
            }} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                      Close
                    </button>}
                </div>
              </div>
            </div>}
          
          {/* Electronic Filing Workflow Modal */}
          {showElectronicWorkflow && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center border-b px-6 py-4">
                  <h2 className="text-xl font-semibold">
                    Electronic Filing Workflow
                  </h2>
                  <button 
                    onClick={() => setShowElectronicWorkflow(false)} 
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <XIcon size={20} />
                  </button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-grow">
                  {/* Progress Steps */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between">
                      {[1, 2, 3, 4].map((step) => (
                        <div key={step} className="flex items-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                            step <= electronicWorkflowStep 
                              ? 'bg-indigo-600 text-white' 
                              : 'bg-gray-200 text-gray-600'
                          }`}>
                            {step}
                          </div>
                          {step < 4 && (
                            <div className={`w-16 h-1 mx-2 ${
                              step < electronicWorkflowStep ? 'bg-indigo-600' : 'bg-gray-200'
                            }`} />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between mt-2 text-xs text-gray-600">
                      <span>Verify Information</span>
                      <span>Select Payment</span>
                      <span>Review & Confirm</span>
                      <span>Submit</span>
                    </div>
                  </div>

                  {/* Step 1: Verify Information */}
                  {electronicWorkflowStep === 1 && (
                    <div className="space-y-6">
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                        <h3 className="font-medium text-blue-800 mb-2">Step 1: Verify Your Information</h3>
                        <p className="text-sm text-blue-700">
                          Please review and confirm your taxpayer information before proceeding with electronic filing.
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-medium text-gray-700 mb-3">Taxpayer Information</h4>
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-600">Business Name</label>
                              <input 
                                type="text" 
                                defaultValue="Small Business LLC" 
                                className="w-full px-3 py-2 border rounded-md mt-1"
                                readOnly
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600">Tax ID (EIN)</label>
                              <input 
                                type="text" 
                                defaultValue="XX-XXX1234" 
                                className="w-full px-3 py-2 border rounded-md mt-1"
                                readOnly
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600">Address</label>
                              <textarea 
                                defaultValue="123 Business Ave\nEnterprise, CA 90210" 
                                className="w-full px-3 py-2 border rounded-md mt-1"
                                rows={3}
                                readOnly
                              />
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <h4 className="font-medium text-gray-700 mb-3">Form Details</h4>
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-gray-600">Form Type</label>
                              <input 
                                type="text" 
                                defaultValue="Form 1040-ES: Estimated Tax" 
                                className="w-full px-3 py-2 border rounded-md mt-1"
                                readOnly
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600">Tax Period</label>
                              <input 
                                type="text" 
                                defaultValue="Q2 2023" 
                                className="w-full px-3 py-2 border rounded-md mt-1"
                                readOnly
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600">Payment Amount</label>
                              <input 
                                type="text" 
                                defaultValue={`$${taxMetrics.quarterlyPayment.toLocaleString()}`}
                                className="w-full px-3 py-2 border rounded-md mt-1"
                                readOnly
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center p-3 bg-amber-50 border border-amber-200 rounded-md">
                        <input type="checkbox" id="verify-info" className="mr-3" />
                        <label htmlFor="verify-info" className="text-sm text-amber-800">
                          I confirm that all taxpayer information is accurate and up-to-date
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Select Payment Method */}
                  {electronicWorkflowStep === 2 && (
                    <div className="space-y-6">
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                        <h3 className="font-medium text-blue-800 mb-2">Step 2: Select Payment Method</h3>
                        <p className="text-sm text-blue-700">
                          Choose how you would like to make your estimated tax payment.
                        </p>
                      </div>
                      
                      <div className="space-y-4">
                        <div className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <input 
                                type="radio" 
                                id="workflow-eftps" 
                                name="workflow-payment" 
                                className="mr-3"
                                checked={selectedPaymentMethod === 'eftps'}
                                onChange={() => setSelectedPaymentMethod('eftps')}
                              />
                              <div>
                                <label htmlFor="workflow-eftps" className="font-medium cursor-pointer">
                                  Electronic Funds Transfer Payment System (EFTPS)
                                </label>
                                <p className="text-sm text-gray-600">
                                  Secure electronic payment directly to the IRS
                                </p>
                              </div>
                            </div>
                            <span className="text-green-600 text-sm font-medium">Recommended</span>
                          </div>
                        </div>
                        
                        <div className="border rounded-lg p-4">
                          <div className="flex items-center">
                            <input 
                              type="radio" 
                              id="workflow-check" 
                              name="workflow-payment" 
                              className="mr-3"
                              checked={selectedPaymentMethod === 'check'}
                              onChange={() => setSelectedPaymentMethod('check')}
                            />
                            <div>
                              <label htmlFor="workflow-check" className="font-medium cursor-pointer">
                                Check or Money Order
                              </label>
                              <p className="text-sm text-gray-600">
                                Traditional payment method by mail
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {selectedPaymentMethod === 'eftps' && (
                        <div className="bg-green-50 border border-green-200 rounded-md p-4">
                          <h4 className="font-medium text-green-800 mb-2">EFTPS Setup Required</h4>
                          <p className="text-sm text-green-700 mb-3">
                            To use EFTPS, you need to:
                          </p>
                          <ul className="text-sm text-green-700 space-y-1">
                            <li>• Have an active EFTPS enrollment</li>
                            <li>• Know your EFTPS PIN</li>
                            <li>• Have bank account information ready</li>
                            <li>• Schedule payment for the due date</li>
                          </ul>
                          <div className="mt-3">
                            <button className="text-sm text-blue-600 hover:text-blue-800">
                              Learn more about EFTPS enrollment →
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Step 3: Review & Confirm */}
                  {electronicWorkflowStep === 3 && (
                    <div className="space-y-6">
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                        <h3 className="font-medium text-blue-800 mb-2">Step 3: Review & Confirm</h3>
                        <p className="text-sm text-blue-700">
                          Please review all information before submitting your tax form electronically.
                        </p>
                      </div>
                      
                      <div className="bg-gray-50 rounded-lg p-6">
                        <h4 className="font-medium text-gray-700 mb-4">Submission Summary</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">Submission Method</p>
                            <p className="font-medium">Electronic Filing</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Payment Method</p>
                            <p className="font-medium">
                              {selectedPaymentMethod === 'eftps' ? 'EFTPS' : 'Check/Money Order'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Form Type</p>
                            <p className="font-medium">Form 1040-ES</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Payment Amount</p>
                            <p className="font-medium">${taxMetrics.quarterlyPayment.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Due Date</p>
                            <p className="font-medium">{taxMetrics.nextFilingDeadline}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Submission ID</p>
                            <p className="font-medium">TX-{Math.random().toString(36).substring(2, 10).toUpperCase()}</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex items-center">
                          <input type="checkbox" id="confirm-electronic" className="mr-3" />
                          <label htmlFor="confirm-electronic" className="text-sm">
                            I understand that electronic filing is secure and provides immediate confirmation
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input type="checkbox" id="confirm-payment" className="mr-3" />
                          <label htmlFor="confirm-payment" className="text-sm">
                            I confirm the payment amount and method selected
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input type="checkbox" id="confirm-liability" className="mr-3" />
                          <label htmlFor="confirm-liability" className="text-sm">
                            I acknowledge that late filing may result in penalties and interest
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Submit */}
                  {electronicWorkflowStep === 4 && (
                    <div className="space-y-6">
                      <div className="bg-green-50 border border-green-200 rounded-md p-4">
                        <h3 className="font-medium text-green-800 mb-2">Step 4: Submit Your Form</h3>
                        <p className="text-sm text-green-700">
                          You're ready to submit your tax form electronically. Click the submit button below to complete the process.
                        </p>
                      </div>
                      
                      <div className="text-center">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <CheckIcon size={32} className="text-green-600" />
                        </div>
                        <h4 className="font-medium text-gray-700 mb-2">Ready to Submit</h4>
                        <p className="text-sm text-gray-600 mb-6">
                          All information has been verified and you're ready to submit your Form 1040-ES electronically.
                        </p>
                        
                        <button 
                          onClick={completeElectronicFiling}
                          className="px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium"
                        >
                          Submit Form Electronically
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="border-t px-6 py-4 flex justify-between">
                  <button 
                    onClick={() => setShowElectronicWorkflow(false)}
                    className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <div className="space-x-3">
                    {electronicWorkflowStep > 1 && (
                      <button 
                        onClick={() => handleElectronicFilingStep(electronicWorkflowStep - 1)}
                        className="px-4 py-2 border rounded-md text-gray-700 hover:bg-gray-50"
                      >
                        Previous
                      </button>
                    )}
                    {electronicWorkflowStep < 4 && (
                      <button 
                        onClick={() => handleElectronicFilingStep(electronicWorkflowStep + 1)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                      >
                        Next
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>}
    </div>;
};