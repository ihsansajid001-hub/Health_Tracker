'use client';

import { useState } from 'react';

interface MedicalConditionsStepProps {
  data: any;
  setData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function MedicalConditionsStep({ data, setData, onNext, onBack }: MedicalConditionsStepProps) {
  const [showMedications, setShowMedications] = useState(false);

  const commonConditions = [
    { value: 'diabetes', label: 'Diabetes', icon: '🩸' },
    { value: 'hypertension', label: 'High Blood Pressure', icon: '💓' },
    { value: 'heart_disease', label: 'Heart Disease', icon: '❤️' },
    { value: 'asthma', label: 'Asthma', icon: '🫁' },
    { value: 'arthritis', label: 'Arthritis', icon: '🦴' },
    { value: 'depression', label: 'Depression', icon: '🧠' },
    { value: 'anxiety', label: 'Anxiety', icon: '😰' },
    { value: 'thyroid', label: 'Thyroid Issues', icon: '🦋' },
    { value: 'kidney_disease', label: 'Kidney Disease', icon: '🫘' },
    { value: 'liver_disease', label: 'Liver Disease', icon: '🫀' },
    { value: 'osteoporosis', label: 'Osteoporosis', icon: '🦴' },
    { value: 'herniated_disc', label: 'Herniated Disc', icon: '🔄' }
  ];

  const handleConditionToggle = (condition: string) => {
    const currentConditions = data.medical_conditions || [];
    const newConditions = currentConditions.includes(condition)
      ? currentConditions.filter((c: string) => c !== condition)
      : [...currentConditions, condition];
    setData({ ...data, medical_conditions: newConditions });
  };

  const handleNext = () => {
    // This step is optional, so no validation required
    onNext();
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="text-6xl mb-4">🏥</div>
        <h2 className="text-3xl text-ink mb-2">
          Health Information
        </h2>
        <p className="text-muted">
          Optional but helps us provide safer, personalized recommendations
        </p>
        <div className="mt-4 bg-green-500/10 p-3">
          <p className="text-sm text-green-400">
            🔒 This information is encrypted and never shared. You can skip this step.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-ink mb-3">
            Do you have any chronic health conditions? (Select all that apply)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {commonConditions.map((condition) => (
              <button
                key={condition.value}
                onClick={() => handleConditionToggle(condition.value)}
                className={`p-3 border-2 text-center transition-colors ${
                  (data.medical_conditions || []).includes(condition.value)
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-line hover:border-faint'
                }`}
              >
                <div className="text-xl mb-1">{condition.icon}</div>
                <div className="text-xs font-medium text-ink">
                  {condition.label}
                </div>
              </button>
            ))}
          </div>
          <button
            onClick={() => setData({ ...data, medical_conditions: [] })}
            className={`mt-3 w-full p-3 border-2 transition-colors ${
              (!data.medical_conditions || data.medical_conditions.length === 0)
                ? 'border-green-500 bg-green-500/10'
                : 'border-line hover:border-faint'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <span className="text-xl">✅</span>
              <span className="font-medium text-ink">
                No chronic conditions
              </span>
            </div>
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-medium text-ink">
              Current Medications (Optional)
            </label>
            <button
              onClick={() => setShowMedications(!showMedications)}
              className="text-sm text-brand hover:underline"
            >
              {showMedications ? 'Hide' : 'Add medications'}
            </button>
          </div>
          
          {showMedications && (
            <textarea
              value={data.current_medications || ''}
              onChange={(e) => setData({ ...data, current_medications: e.target.value })}
              placeholder="List your current medications, dosages, and frequency..."
              className="w-full px-4 py-3 border border-line bg-surface text-ink resize-none"
              rows={4}
            />
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-3">
            For Women: Are you currently pregnant or breastfeeding?
          </label>
          <div className="space-y-2">
            {[
              { value: 'no', label: 'No' },
              { value: 'pregnant', label: 'Pregnant' },
              { value: 'breastfeeding', label: 'Breastfeeding' },
              { value: 'prefer_not_to_say', label: 'Prefer not to say' },
              { value: 'not_applicable', label: 'Not applicable' }
            ].map((option) => (
              <div key={option.value} className="flex items-center space-x-3">
                <input
                  type="radio"
                  id={option.value}
                  name="pregnancy_status"
                  checked={data.pregnancy_status === option.value}
                  onChange={() => setData({ ...data, pregnancy_status: option.value })}
                  className="w-4 h-4 text-brand"
                />
                <label htmlFor={option.value} className="text-ink">
                  {option.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-brand/10 p-4">
          <h4 className="font-semibold text-ink mb-2">How This Helps</h4>
          <div className="text-sm text-ink space-y-1">
            <p>• Exercise safety: Blocks contraindicated exercises</p>
            <p>• Nutrition warnings: Alerts for dietary restrictions</p>
            <p>• Medication tracking: Reminders and interactions</p>
            <p>• Personalized limits: Safe ranges for all activities</p>
          </div>
        </div>

        <div className="bg-warn/10 p-4">
          <h4 className="font-semibold text-warn mb-2">⚠️ Important Disclaimer</h4>
          <div className="text-sm text-warn space-y-1">
            <p>• This app is for wellness tracking only</p>
            <p>• Not a substitute for professional medical care</p>
            <p>• Always consult your doctor for medical decisions</p>
            <p>• Emergency resources are always available in the app</p>
          </div>
        </div>

        <div className="bg-red-500/10 p-4 border border-red-500/40">
          <h4 className="font-semibold text-red-400 mb-2">🚨 Emergency Resources</h4>
          <div className="text-sm text-red-400 space-y-1">
            <p>• Emergency: 911</p>
            <p>• Suicide Prevention: 988</p>
            <p>• Crisis Text: Text HOME to 741741</p>
            <p>• Poison Control: 1-800-222-1222</p>
          </div>
        </div>
      </div>

      <div className="flex space-x-3 pt-6">
        <button
          onClick={onBack}
          className="flex-1 py-3 px-6 border-2 border-line text-ink font-semibold hover:bg-line transition-colors"
        >
          ← Back
        </button>
        <button
          onClick={handleNext}
          className="flex-1 py-3 px-6 bg-brand text-black font-semibold transition-colors"
        >
          Complete Setup →
        </button>
      </div>
    </div>
  );
}