'use client';

import { AlertTriangle } from 'lucide-react';

interface ContentWarningProps {
  type: 'trauma' | 'eating_disorder' | 'anxiety' | 'general';
  message?: string;
  onProceed: () => void;
  onGoBack: () => void;
}

export default function ContentWarning({ type, message, onProceed, onGoBack }: ContentWarningProps) {
  const getWarningContent = () => {
    switch (type) {
      case 'trauma':
        return {
          title: 'Trauma-Sensitive Content',
          description: 'This content may discuss topics related to trauma, difficult emotions, or challenging life experiences.',
        };
      case 'eating_disorder':
        return {
          title: 'Eating Disorder Sensitivity',
          description: 'This content discusses food, weight, or body image. If you have a history of eating disorders, please proceed with caution.',
        };
      case 'anxiety':
        return {
          title: 'Anxiety-Related Content',
          description: 'This content may discuss anxiety, stress, or worry. Take breaks if needed.',
        };
      default:
        return {
          title: 'Content Notice',
          description: 'This content may be sensitive for some users.',
        };
    }
  };

  const content = getWarningContent();

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface max-w-md w-full">
        {/* Header */}
        <div className="bg-brand p-6 text-black">
          <div className="flex items-center space-x-3">
            <AlertTriangle size={28} />
            <h2 className="text-2xl">
              {content.title}
            </h2>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-ink">
            {message || content.description}
          </p>

          <div className="bg-brand/10 border-l-4 border-brand p-4">
            <p className="text-sm text-brand">
              <strong>Your wellbeing matters.</strong> You can always skip this content and return when you're ready.
            </p>
          </div>

          <div className="text-sm text-muted">
            <p className="font-semibold mb-2">If you need support:</p>
            <ul className="space-y-1">
              <li>• Crisis Text Line: Text HOME to 741741</li>
              <li>• National Suicide Prevention: 988</li>
              <li>• ANAD eating disorders helpline (US): 1-888-375-7767</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-raised p-6 space-y-3">
          <button
            onClick={onProceed}
            className="w-full py-3 bg-brand text-black font-semibold transition-all"
          >
            I Understand, Continue
          </button>
          <button
            onClick={onGoBack}
            className="w-full py-3 border-2 border-line font-semibold text-ink hover:bg-line transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
