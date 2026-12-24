'use client';

import { useEffect } from 'react';
import { startApp } from '@/lib/install';

export default function AppStart() {
  useEffect(startApp, []);
  return null;
}
