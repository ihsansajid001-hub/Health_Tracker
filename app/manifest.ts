import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LifeScore',
    short_name: 'LifeScore',
    description: 'Sleep, workouts, food, water and mood in one score.',
    id: '/dashboard',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    categories: ['health', 'fitness', 'lifestyle'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Log food', url: '/dashboard/nutrition' },
      { name: 'Log water', url: '/dashboard/hydration' },
      { name: 'Start a workout', url: '/dashboard/fitness' },
    ],
  };
}
