import { useState } from 'react';

interface Props {
  data: any;
  setData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function PhysicalStatsStep({ data, setData, onNext, onBack }: Props) {
  const [problem, setProblem] = useState('');
  const calculateBMI = () => {
    if (!data.height || !data.weight) return null;
    const heightM = data.height / 100;
    return (data.weight / (heightM * heightM)).toFixed(1);
  };

  const bmi = calculateBMI();

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-brand' };
    if (bmi < 25) return { label: 'Normal', color: 'text-green-400' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-warn' };
    return { label: 'Obese', color: 'text-red-400' };
  };

  const handleNext = () => {
    if (!data.height || !data.weight) {
      setProblem('Please enter your height and weight');
      return;
    }
    onNext();
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="text-5xl mb-3">📏</div>
        <h2 className="text-3xl text-ink">Your Body Metrics</h2>
        <p className="text-muted mt-2">
          Help us calculate your personalized goals
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-2">
            Height (cm) <span className="text-red-400">*</span>
          </label>
          <input
            type="number"
            value={data.height || ''}
            onChange={(e) => setData({ ...data, height: parseInt(e.target.value) || 0 })}
            className="w-full px-4 py-3 border border-line focus:ring-2 focus:ring-brand bg-surface text-ink"
            placeholder="170"
            min="100"
            max="250"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-2">
            Weight (kg) <span className="text-red-400">*</span>
          </label>
          <input
            type="number"
            value={data.weight || ''}
            onChange={(e) => setData({ ...data, weight: parseInt(e.target.value) || 0 })}
            className="w-full px-4 py-3 border border-line focus:ring-2 focus:ring-brand bg-surface text-ink"
            placeholder="70"
            min="30"
            max="300"
          />
        </div>
      </div>

      {bmi && (
        <div className="p-4 bg-brand/10 border border-brand/40">
          <div className="text-center">
            <p className="text-sm text-muted mb-1">Your BMI</p>
            <p className="text-3xl font-bold text-ink">{bmi}</p>
            <p className={`text-sm font-semibold mt-1 ${getBMICategory(parseFloat(bmi)).color}`}>
              {getBMICategory(parseFloat(bmi)).label}
            </p>
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-ink mb-2">
          Target Weight (kg) - Optional
        </label>
        <input
          type="number"
          value={data.target_weight || ''}
          onChange={(e) => setData({ ...data, target_weight: parseInt(e.target.value) || undefined })}
          className="w-full px-4 py-3 border border-line focus:ring-2 focus:ring-brand bg-surface text-ink"
          placeholder="65"
          min="30"
          max="300"
        />
        <p className="mt-2 text-xs text-muted">
          Only if your goal is weight-related
        </p>
      </div>

      {problem && <p role="alert" className="border-l-4 border-l-red-500 bg-raised px-4 py-3 text-sm font-bold text-ink">{problem}</p>}

      <div className="flex space-x-3 pt-4">
        <button
          onClick={onBack}
          className="flex-1 py-3 border-2 border-line text-ink font-semibold hover:bg-line transition-colors"
        >
          ← Back
        </button>
        <button
          onClick={handleNext}
          className="flex-1 py-3 bg-brand text-black font-semibold transition-all"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
