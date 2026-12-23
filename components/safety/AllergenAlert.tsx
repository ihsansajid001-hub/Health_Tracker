'use client';

import { AlertTriangle, X } from 'lucide-react';

interface AllergenAlertProps {
  allergens: string[];
  foodName: string;
  onAcknowledge: () => void;
  onCancel: () => void;
}

export default function AllergenAlert({ allergens, foodName, onAcknowledge, onCancel }: AllergenAlertProps) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-surface max-w-md w-full animate-scale-in">
        {/* Header - RED ALERT */}
        <div className="bg-red-700 p-6 relative">
          <div className="flex items-center space-x-3">
            <div className="animate-pulse">
              <AlertTriangle size={36} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl text-white">
                🚨 ALLERGEN ALERT
              </h2>
              <p className="text-red-100 text-sm">
                CRITICAL WARNING
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-red-500/10 border-2 border-red-500 p-4">
            <p className="font-bold text-red-400 text-lg mb-2">
              ⚠️ DO NOT CONSUME
            </p>
            <p className="text-red-400">
              This food contains allergens that you have listed in your profile.
            </p>
          </div>

          <div>
            <p className="text-ink mb-2">
              <strong>Food:</strong> {foodName}
            </p>
            <p className="text-ink mb-2">
              <strong>Detected Allergens:</strong>
            </p>
            <div className="space-y-2">
              {allergens.map((allergen, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 bg-red-500/10 p-3 border border-red-500/40"
                >
                  <AlertTriangle size={20} className="text-red-400" />
                  <span className="font-semibold text-red-400">
                    {allergen}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-warn/10 border-l-4 border-warn p-4">
            <p className="text-sm text-warn">
              <strong>Severe Allergic Reaction Risk:</strong>
              <br />
              Consuming this food may cause anaphylaxis, a life-threatening allergic reaction.
            </p>
          </div>

          <div className="text-sm text-muted space-y-1">
            <p><strong>Symptoms of anaphylaxis:</strong></p>
            <ul className="list-disc ml-5">
              <li>Difficulty breathing or throat swelling</li>
              <li>Rapid pulse or drop in blood pressure</li>
              <li>Dizziness or loss of consciousness</li>
              <li>Severe skin reactions (hives, swelling)</li>
            </ul>
            <p className="font-bold text-red-400 mt-2">
              If symptoms occur: Use EpiPen and call 911 immediately
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-raised p-6 space-y-3">
          <button
            onClick={onCancel}
            className="w-full py-3 bg-brand text-black font-semibold transition-all"
          >
            ✓ I Will Not Eat This
          </button>
          <button
            onClick={onAcknowledge}
            className="w-full py-3 border-2 border-line font-semibold text-ink hover:bg-line transition-colors text-sm"
          >
            I Understand the Risk (Dismiss Warning)
          </button>
        </div>
      </div>
    </div>
  );
}
