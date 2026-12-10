import { useMemo } from 'react';
import { getSectionCover } from '@/services/illustrations';

export function useSectionCovers() {
  return useMemo(() => ({
    exercises: getSectionCover('exercises'),
    sounds: getSectionCover('sounds'),
    race: getSectionCover('race'),
    madd: getSectionCover('madd'),
    flag: getSectionCover('flag'),
    drawing: getSectionCover('drawing'),
  }), []);
}
