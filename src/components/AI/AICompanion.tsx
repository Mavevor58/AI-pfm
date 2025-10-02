import React, { useEffect, useState } from 'react';
import { XIcon, SendIcon, MinimizeIcon, MaximizeIcon, MessageSquareIcon, PinIcon, BrainIcon } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

// Import Hugging Face service with error handling
let getHuggingFaceService: any = null;
try {
  const hfModule = require('../../services/huggingfaceService');
  getHuggingFaceService = hfModule.getHuggingFaceService;
} catch (error) {
  console.warn('Hugging Face service not available, using fallback mode:', error);
  getHuggingFaceService = null;
}
interface AICompanionProps {
  visible: boolean;
  onToggleVisibility: () => void;
}
export const AICompanion: React.FC<AICompanionProps> = ({
  visible,
  onToggleVisibility
}) => {
  const {
    transactions,
    isDataLoaded,
    currency
  } = useData();
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: isDataLoaded ? "Hello! I'm your financial AI companion. I've analyzed your data and I'm ready to help." : "Hello! I'm your financial AI companion. Upload some financial data to get personalized insights."
  }]);
  const [input, setInput] = useState('');
  const [minimized, setMinimized] = useState(false);
  const [isPinned, setIsPinned] = useState(true); // Default to pinned
  const [isLoading, setIsLoading] = useState(false);
  const [useHuggingFace, setUseHuggingFace] = useState(true);
  // Update initial message when data is loaded
  useEffect(() => {
    if (isDataLoaded) {
      setMessages([{
        role: 'assistant',
        content: "Hello! I'm your financial AI companion. I've analyzed your data and I'm ready to help."
      }]);
    }
  }, [isDataLoaded]);
  const handleSendMessage = async () => {
    if (!input.trim()) return;
    
    // Add user message
    setMessages(prev => [...prev, {
      role: 'user',
      content: input
    }]);
    
    setIsLoading(true);
    
    try {
      let response = "I'm analyzing your question...";
      
      if (useHuggingFace && isDataLoaded && getHuggingFaceService) {
        const huggingFaceService = getHuggingFaceService();
        if (huggingFaceService) {
          // Use Hugging Face for AI responses
          const context = {
            transactions: transactions.slice(-50), // Last 50 transactions for context
            revenue: transactions.filter(t => t.type === 'revenue').reduce((sum, t) => sum + t.amount, 0),
            expenses: transactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).reduce((sum, t) => sum + Math.abs(t.amount), 0),
            currency: currency
          };
          
          const aiResponse = await huggingFaceService.generateChatResponse(input, context);
          response = aiResponse.text;
        }
      } else {
        // Fallback to simulated responses
      if (!isDataLoaded) {
        response = "I notice you haven't uploaded any financial data yet. Please upload your transaction data so I can provide personalized insights.";
      } else {
        // Generate responses based on actual data when available
        if (input.toLowerCase().includes('tax')) {
          // Calculate estimated tax liability based on profit
          const revenue = transactions.reduce((sum, t) => t.type === 'revenue' ? sum + t.amount : sum, 0);
          const expenses = transactions.reduce((sum, t) => ['expense', 'tax', 'payroll'].includes(t.type) ? sum + Math.abs(t.amount) : sum, 0);
          const profit = revenue - expenses;
          const estimatedTax = Math.round(profit * 0.25); // Simple 25% tax rate
          response = `Based on your current financial data, your estimated tax liability for the next quarter is ${currency}${estimatedTax.toLocaleString()}. This is calculated using a simplified 25% tax rate on your profit of ${currency}${profit.toLocaleString()}.`;
        } else if (input.toLowerCase().includes('cash') || input.toLowerCase().includes('cashflow')) {
          // Calculate cash position and burn rate
          const totalCash = transactions.reduce((sum, t) => sum + t.amount, 0);
          const monthlyExpenses = Math.abs(transactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).reduce((sum, t) => sum + t.amount, 0)) / 3; // Assume data spans roughly 3 months
          const runway = monthlyExpenses > 0 ? totalCash / monthlyExpenses : 0;
          response = `Your current cash position is ${currency}${totalCash.toLocaleString()} with a monthly burn rate of approximately ${currency}${Math.round(monthlyExpenses).toLocaleString()}. This gives you a runway of about ${runway.toFixed(1)} months at current burn rate. I recommend reviewing your accounts receivable to identify any overdue payments that could be collected sooner.`;
        } else if (input.toLowerCase().includes('revenue') || input.toLowerCase().includes('grow')) {
          // Calculate revenue insights
          const revenue = transactions.reduce((sum, t) => t.type === 'revenue' ? sum + t.amount : sum, 0);
          const growthScenario = Math.round(revenue * 1.2); // 20% growth
          // Calculate tax impact
          const expenses = transactions.reduce((sum, t) => ['expense', 'tax', 'payroll'].includes(t.type) ? sum + Math.abs(t.amount) : sum, 0);
          const currentProfit = revenue - expenses;
          const growthProfit = growthScenario - expenses;
          const currentTax = Math.round(currentProfit * 0.25);
          const growthTax = Math.round(growthProfit * 0.25);
          response = `If revenue grows by 20% next quarter to ${currency}${growthScenario.toLocaleString()}, your projected tax liability would increase from ${currency}${currentTax.toLocaleString()} to approximately ${currency}${growthTax.toLocaleString()}, but your cash position would improve by an estimated ${currency}${Math.round(growthProfit - currentProfit).toLocaleString()}.`;
        } else if (input.toLowerCase().includes('expense') || input.toLowerCase().includes('cost')) {
          // Calculate expense insights
          const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Math.abs(t.amount), 0);
          // Group expenses by category
          const categories = new Map();
          transactions.filter(t => t.type === 'expense').forEach(t => {
            const currentAmount = categories.get(t.category) || 0;
            categories.set(t.category, currentAmount + Math.abs(t.amount));
          });
          // Find top 3 expense categories
          const topCategories = Array.from(categories.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
          response = `Your total expenses are ${currency}${expenses.toLocaleString()}. Your top spending categories are: ${topCategories.map(([category, amount]) => `${category} (${currency}${Math.round(amount).toLocaleString()})`).join(', ')}. Consider reviewing these areas for potential cost-saving opportunities.`;
        } else {
          response = `I can help with questions about your finances, taxes, compliance requirements, or fraud detection. Based on your data, I see ${transactions.length} transactions totaling ${currency}${Math.round(transactions.reduce((sum, t) => sum + (t.type === 'revenue' ? t.amount : 0), 0)).toLocaleString()} in revenue. What specific aspect would you like insights on?`;
        }
      }
      }
      
      // Add AI response
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response
      }]);
      
    } catch (error) {
      console.error('AI response generation failed:', error);
      setUseHuggingFace(false);
      
      // Fallback response
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I apologize, but I'm having trouble processing your request right now. Please try again or ask a different question."
      }]);
    } finally {
      setIsLoading(false);
    }
    
    setInput('');
  };
  const toggleMinimize = () => {
    setMinimized(!minimized);
  };
  const togglePin = () => {
    setIsPinned(!isPinned);
  };
  // Handle close action with pin behavior
  const handleClose = () => {
    if (!isPinned) {
      onToggleVisibility();
    }
  };
  // If not visible and not pinned, return null
  if (!visible) return null;
  // If minimized, show the small floating button
  if (minimized) {
    return <div className="fixed bottom-4 right-4 bg-indigo-600 text-white rounded-full p-3 shadow-lg cursor-pointer z-50 flex items-center space-x-2 hover:bg-indigo-700 transition-colors duration-200" onClick={toggleMinimize}>
        <MessageSquareIcon size={24} />
        <span className="text-sm font-medium">AI Assistant</span>
      </div>;
  }
  // Full AI companion view
  return <div className="fixed bottom-4 right-4 w-96 h-96 bg-white rounded-lg shadow-xl flex flex-col border border-gray-200 overflow-hidden z-50 transition-all duration-300">
      <div className="bg-indigo-600 text-white px-4 py-3 flex justify-between items-center">
        <div className="flex items-center space-x-2">
        <h3 className="font-medium">Financial AI Companion</h3>
          {useHuggingFace && (
            <div className="flex items-center space-x-1 bg-indigo-500 rounded-full px-2 py-1">
              <BrainIcon size={12} />
              <span className="text-xs">HF</span>
            </div>
          )}
        </div>
        <div className="flex space-x-2">
          <button onClick={togglePin} className="text-white hover:text-indigo-200 transition-colors duration-200" title={isPinned ? 'Unpin' : 'Pin'}>
            <PinIcon size={18} className={isPinned ? 'text-white' : 'text-indigo-300'} />
          </button>
          <button onClick={toggleMinimize} className="text-white hover:text-indigo-200 transition-colors duration-200" title="Minimize">
            <MinimizeIcon size={18} />
          </button>
          {!isPinned && <button onClick={handleClose} className="text-white hover:text-indigo-200 transition-colors duration-200" title="Close">
              <XIcon size={18} />
            </button>}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg px-4 py-2 ${message.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
              {message.content}
            </div>
          </div>)}
      </div>
      <div className="border-t border-gray-200 p-3">
        <div className="flex items-center">
          <input 
            type="text" 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            onKeyPress={e => e.key === 'Enter' && handleSendMessage()} 
            placeholder="Ask a question about your finances..." 
            className="flex-1 border rounded-l-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500" 
            disabled={isLoading}
          />
          <button 
            onClick={handleSendMessage} 
            disabled={isLoading}
            className="bg-indigo-600 text-white rounded-r-lg px-3 py-2 hover:bg-indigo-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
            <SendIcon size={18} />
            )}
          </button>
        </div>
      </div>
    </div>;
};