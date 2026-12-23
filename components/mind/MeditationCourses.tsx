'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle, Clock, Lock, Play } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { COURSES, type Course } from '@/lib/meditation';
import MeditationPlayer from './MeditationPlayer';

const ICONS: Record<Course['category'], string> = { stress: '😌', sleep: '😴', focus: '🎯', anxiety: '💚' };

type Progress = Record<string, number>; // course id -> finished days

export default function MeditationCourses() {
  const [progress, setProgress] = useState<Progress>({});
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonIndex, setLessonIndex] = useState<number | null>(null);

  // Progress is kept on this device, separately for each account.
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const key = `meditation_courses_${user.id}`;
      try { setProgress(JSON.parse(localStorage.getItem(key) ?? '{}')); } catch {}
      setStorageKey(key);
    })();
  }, []);

  const course = COURSES.find(c => c.id === courseId);
  const finished = (c: Course) => Math.min(progress[c.id] ?? 0, c.lessons.length);

  const finishLesson = (c: Course, index: number) => {
    if (index < finished(c)) return; // repeating an earlier day
    const next = { ...progress, [c.id]: index + 1 };
    setProgress(next);
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
  };

  if (course && lessonIndex !== null) {
    const lesson = course.lessons[lessonIndex];
    return (
      <MeditationPlayer
        title={`Day ${lessonIndex + 1}: ${lesson.title}`}
        description={lesson.description}
        minutes={lesson.minutes}
        techniques={lesson.techniques}
        sleep={course.category === 'sleep'}
        onBack={() => setLessonIndex(null)}
        onFinish={() => finishLesson(course, lessonIndex)}
      />
    );
  }

  if (course) {
    const done = finished(course);
    return (
      <div className="space-y-6">
        <button onClick={() => setCourseId(null)} className="flex items-center gap-2 text-sm font-semibold text-orange-500 hover:text-orange-600">
          <ArrowLeft size={16} /> All courses
        </button>
        <div>
          <h3 className="text-xl font-black text-gray-900">{ICONS[course.category]} {course.title}</h3>
          <p className="text-sm text-gray-500 mt-1">{course.description}</p>
          <ProgressBar done={done} total={course.lessons.length} />
        </div>
        <ol className="space-y-2">
          {course.lessons.map((lesson, i) => {
            const complete = i < done;
            const locked = i > done;
            return (
              <li key={i}>
                <button onClick={() => setLessonIndex(i)} disabled={locked}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl border border-gray-100 text-left hover:border-orange-300 disabled:opacity-50 disabled:hover:border-gray-100 transition-colors">
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    complete ? 'bg-emerald-500 text-white' : locked ? 'bg-gray-100 text-gray-400' : 'bg-orange-500 text-white'
                  }`}>
                    {complete ? <CheckCircle size={18} /> : locked ? <Lock size={15} /> : <Play size={15} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-gray-900 text-sm">Day {i + 1}: {lesson.title}</span>
                    <span className="block text-xs text-gray-500">{lesson.description}</span>
                  </span>
                  <span className="flex items-center gap-1 text-xs text-gray-500 flex-shrink-0"><Clock size={13} /> {lesson.minutes} min</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-gray-400">Finish a day to open the next one. Your progress is saved on this device.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {COURSES.map(c => {
        const done = finished(c);
        return (
          <button key={c.id} onClick={() => setCourseId(c.id)}
            className="text-left p-6 rounded-2xl border border-gray-100 hover:border-orange-300 hover:shadow-md transition-all">
            <span className="flex items-center justify-between mb-3">
              <span className="text-3xl">{ICONS[c.category]}</span>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 capitalize">{c.difficulty}</span>
            </span>
            <span className="block font-black text-gray-900">{c.title}</span>
            <span className="block text-sm text-gray-500 mt-1">{c.description}</span>
            <span className="flex items-center gap-1.5 text-xs text-gray-500 mt-3">
              <Calendar size={13} /> {c.lessons.length} days, {c.lessons[0].minutes} to {c.lessons[c.lessons.length - 1].minutes} minutes each
            </span>
            {done > 0 && <ProgressBar done={done} total={c.lessons.length} />}
          </button>
        );
      })}
    </div>
  );
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <span className="block mt-4">
      <span className="flex justify-between text-xs font-semibold text-gray-500 mb-1.5">
        <span>{done === total ? 'Course finished' : `${done} of ${total} days done`}</span>
        <span>{Math.round((done / total) * 100)}%</span>
      </span>
      <span className="block h-2 bg-gray-100 rounded-full overflow-hidden">
        <span className="block h-full bg-orange-500 rounded-full" style={{ width: `${(done / total) * 100}%` }} />
      </span>
    </span>
  );
}
