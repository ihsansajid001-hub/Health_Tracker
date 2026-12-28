'use client';

import { useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle, Clock, Lock, Play } from 'lucide-react';
import { COURSES, type Course } from '@/lib/meditation';
import { joinCourses, type CourseProgress } from '@/lib/progress';
import { useProgress } from '@/lib/useProgress';
import MeditationPlayer from './MeditationPlayer';

const ICONS: Record<Course['category'], string> = { stress: '😌', sleep: '😴', focus: '🎯', anxiety: '💚' };

export default function MeditationCourses() {
  const { value, status, load, save } = useProgress<CourseProgress>('courses', joinCourses);
  const progress = value ?? {};
  const [unsaved, setUnsaved] = useState<{ course: Course; index: number } | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonIndex, setLessonIndex] = useState<number | null>(null);

  const course = COURSES.find(c => c.id === courseId);
  const finished = (c: Course) => Math.min(progress[c.id] ?? 0, c.lessons.length);

  const finishLesson = async (c: Course, index: number) => {
    const saved = await save(current => joinCourses(current, { [c.id]: index + 1 })); // repeating an earlier day changes nothing
    setUnsaved(saved ? null : { course: c, index });
  };

  const problem = unsaved
    ? <p role="alert" className="mb-4 text-sm font-bold text-red-400">Day {unsaved.index + 1} was not saved. <button type="button" onClick={() => finishLesson(unsaved.course, unsaved.index)} className="underline">Try again</button></p>
    : status === 'failed' && <p role="alert" className="mb-4 text-sm font-bold text-red-400">Your progress could not be loaded. <button type="button" onClick={load} className="underline">Try again</button></p>;

  if (course && lessonIndex !== null) {
    const lesson = course.lessons[lessonIndex];
    return (
      <>
      {problem}
      <MeditationPlayer
        title={`Day ${lessonIndex + 1}: ${lesson.title}`}
        description={lesson.description}
        minutes={lesson.minutes}
        techniques={lesson.techniques}
        sleep={course.category === 'sleep'}
        onBack={() => setLessonIndex(null)}
        onFinish={() => finishLesson(course, lessonIndex)}
      />
      </>
    );
  }

  if (course) {
    const done = finished(course);
    return (
      <div className="space-y-6">
        <button onClick={() => setCourseId(null)} className="flex items-center gap-2 text-sm font-semibold text-brand hover:text-white">
          <ArrowLeft size={16} /> All courses
        </button>
        {problem}
        <div>
          <h3 className="text-xl text-ink">{ICONS[course.category]} {course.title}</h3>
          <p className="text-sm text-muted mt-1">{course.description}</p>
          <ProgressBar done={done} total={course.lessons.length} />
        </div>
        <ol className="space-y-2">
          {course.lessons.map((lesson, i) => {
            const complete = i < done;
            const locked = i > done;
            return (
              <li key={i}>
                <button onClick={() => setLessonIndex(i)} disabled={locked}
                  className="w-full flex items-center gap-4 p-4 border border-line text-left hover:border-brand/40 disabled:opacity-50 disabled:hover:border-faint transition-colors">
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    complete ? 'bg-emerald-500 text-white' : locked ? 'bg-raised text-muted' : 'bg-brand text-black'
                  }`}>
                    {complete ? <CheckCircle size={18} /> : locked ? <Lock size={15} /> : <Play size={15} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-ink text-sm">Day {i + 1}: {lesson.title}</span>
                    <span className="block text-xs text-muted">{lesson.description}</span>
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted flex-shrink-0"><Clock size={13} /> {lesson.minutes} min</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-muted">Finish a day to open the next one. Your progress is the same on all your devices.</p>
      </div>
    );
  }

  return (
    <>
    {problem}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {COURSES.map(c => {
        const done = finished(c);
        return (
          <button key={c.id} onClick={() => setCourseId(c.id)}
            className="text-left p-6 border border-line hover:border-brand/40 transition-all">
            <span className="flex items-center justify-between mb-3">
              <span className="text-3xl">{ICONS[c.category]}</span>
              <span className="text-[11px] font-bold px-2.5 py-1 bg-raised text-muted capitalize">{c.difficulty}</span>
            </span>
            <span className="block font-black text-ink">{c.title}</span>
            <span className="block text-sm text-muted mt-1">{c.description}</span>
            <span className="flex items-center gap-1.5 text-xs text-muted mt-3">
              <Calendar size={13} /> {c.lessons.length} days, {c.lessons[0].minutes} to {c.lessons[c.lessons.length - 1].minutes} minutes each
            </span>
            {done > 0 && <ProgressBar done={done} total={c.lessons.length} />}
          </button>
        );
      })}
    </div>
    </>
  );
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <span className="block mt-4">
      <span className="flex justify-between text-xs font-semibold text-muted mb-1.5">
        <span>{done === total ? 'Course finished' : `${done} of ${total} days done`}</span>
        <span>{Math.round((done / total) * 100)}%</span>
      </span>
      <span className="block h-2 bg-raised overflow-hidden">
        <span className="block h-full bg-brand bar-grow" style={{ width: `${(done / total) * 100}%` }} />
      </span>
    </span>
  );
}
