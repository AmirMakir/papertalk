// The film's clock: film.json (scene order, lead, tail, breath) and voice/cues.json (each clip's length and the
// times of its key words). Every beat in a scene is a cue: const cue = cuesOf('s03'); cue('the corner').
import { makeTiming } from 'papertalk/kit/3d';
import cues from '../voice/cues.json';
import film from '../film.json';

export const T = makeTiming(film, cues);
export const cuesOf = T.cuesOf;
