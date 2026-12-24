import { useState } from 'react';

interface Props {
  data: any;
  setData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function BasicProfileStep({ data, setData, onNext, onBack }: Props) {
  const [problem, setProblem] = useState('');
  const calculateAge = (dob: string) => {
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleDOBChange = (dob: string) => {
    const age = calculateAge(dob);
    setData({ ...data, date_of_birth: dob, age });
  };

  const handleNext = () => {
    if (!data.date_of_birth || !data.gender) {
      setProblem('Please fill in all required fields');
      return;
    }
    if (data.age < 13) {
      setProblem('You must be at least 13 years old to use this app');
      return;
    }
    onNext();
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="text-5xl mb-3">👋</div>
        <h2 className="text-3xl text-ink">Tell Us About Yourself</h2>
        <p className="text-muted mt-2">
          We use this to calculate accurate health metrics
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-2">
          Full Name (Optional)
        </label>
        <input
          type="text"
          value={data.full_name || ''}
          onChange={(e) => setData({ ...data, full_name: e.target.value })}
          className="w-full px-4 py-3 border border-line focus:ring-2 focus:ring-brand bg-surface text-ink"
          placeholder="John Doe"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-2">
          Date of Birth <span className="text-red-400">*</span>
        </label>
        <input
          type="date"
          value={data.date_of_birth || ''}
          onChange={(e) => handleDOBChange(e.target.value)}
          max={new Date().toISOString().split('T')[0]}
          className="w-full px-4 py-3 border border-line focus:ring-2 focus:ring-brand bg-surface text-ink"
          required
        />
        {data.age && (
          <p className="mt-2 text-sm text-muted">
            Age: {data.age} years old
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-3">
          Gender <span className="text-red-400">*</span>
        </label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: 'male', label: 'Male', icon: '👨' },
            { value: 'female', label: 'Female', icon: '👩' },
            { value: 'other', label: 'Other', icon: '🧑' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setData({ ...data, gender: option.value })}
              className={`p-4 border-2 transition-all ${
                data.gender === option.value
                  ? 'border-brand bg-brand/10'
                  : 'border-line hover:border-brand/40'
              }`}
            >
              <div className="text-3xl mb-2">{option.icon}</div>
              <div className="font-semibold text-ink">{option.label}</div>
            </button>
          ))}
        </div>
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
