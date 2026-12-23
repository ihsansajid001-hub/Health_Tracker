'use client';

import { useState } from 'react';
import { Play, Clock } from 'lucide-react';
import meditationsData from '@/data/meditations.json';
import { SESSION_TECHNIQUES } from '@/lib/meditation';
import MeditationPlayer from './MeditationPlayer';

export default function MeditationLibrary() {
  const [selectedCategory, setSelectedCategory] = useState(meditationsData.categories[0].id);

  const [sessionId, setSessionId] = useState<string | null>(null);

  const currentCategory = meditationsData.categories.find(c => c.id === selectedCategory);
  const session = currentCategory?.sessions.find(s => s.id === sessionId);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-500/10 text-green-400';
      case 'intermediate': return 'bg-brand/10 text-brand';
      case 'advanced': return 'bg-brand/10 text-brand';
      default: return 'bg-raised text-ink';
    }
  };

  if (session) return (
    <MeditationPlayer
      title={session.name}
      description={session.description}
      minutes={session.duration}
      techniques={SESSION_TECHNIQUES[session.id]}
      sleep={selectedCategory === 'sleep'}
      onBack={() => setSessionId(null)}
    />
  );

  return (
    <div className="space-y-6">
      {/* Category Tabs */}
      <div className="flex overflow-x-auto space-x-2 pb-2">
        {meditationsData.categories.map(category => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`px-4 py-2 font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === category.id
                ? 'bg-brand text-black'
                : 'bg-surface text-ink hover:bg-brand/10'
            }`}
          >
            {category.icon} {category.name}
          </button>
        ))}
      </div>

      {/* Meditation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {currentCategory?.sessions.map(session => (
          <div
            key={session.id}
            className="card overflow-hidden"
          >
            {/* Session Header */}
            <div className="p-4 bg-brand">
              <h3 className="text-2xl text-black">{session.name}</h3>
              <div className="flex items-center space-x-2 mt-2">
                <Clock size={16} className="text-black" />
                <span className="text-black font-semibold text-sm">{session.duration} minutes</span>
              </div>
            </div>

            {/* Session Details */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className={`px-2 py-1 text-xs font-semibold ${getDifficultyColor(session.difficulty)}`}>
                  {session.difficulty}
                </span>
              </div>

              <p className="text-sm text-muted">
                {session.description}
              </p>

              {/* Benefits */}
              <div className="space-y-1">
                <p className="text-xs font-semibold text-ink">
                  Benefits:
                </p>
                <div className="flex flex-wrap gap-1">
                  {session.benefits.map((benefit, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-brand/10 text-brand text-xs"
                    >
                      {benefit}
                    </span>
                  ))}
                </div>
              </div>

              {/* Start Button */}
              <button
                onClick={() => setSessionId(session.id)}
                className="w-full py-3 bg-brand text-black font-semibold flex items-center justify-center space-x-2 transition-all"
              >
                <Play size={20} />
                <span>Start Meditation</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
