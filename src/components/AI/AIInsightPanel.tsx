import React from 'react';
import { LightbulbIcon, ChevronRightIcon } from 'lucide-react';
interface AIInsightPanelProps {
  insight: string;
  isClickable?: boolean;
  onClick?: () => void;
  clickableText?: string;
}
export const AIInsightPanel: React.FC<AIInsightPanelProps> = ({
  insight,
  isClickable = false,
  onClick,
  clickableText
}) => {
  const handleClick = () => {
    if (isClickable && onClick) {
      onClick();
    }
  };

  return <div className={`mt-4 p-3 bg-blue-50 border border-blue-100 rounded-md ${isClickable ? 'cursor-pointer hover:bg-blue-100 transition-colors' : ''}`}
      onClick={handleClick}>
      <div className="flex items-start">
        <div className="p-1.5 bg-blue-100 rounded-full mr-3">
          <LightbulbIcon size={16} className="text-blue-600" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-medium text-blue-800">AI Insight</h4>
          <p className="text-sm text-blue-700 mt-1">{insight}</p>
          {isClickable && clickableText && (
            <div className="flex items-center mt-2 text-xs text-blue-600">
              <span>{clickableText}</span>
              <ChevronRightIcon size={12} className="ml-1" />
            </div>
          )}
        </div>
      </div>
    </div>;
};