import {Composition} from 'remotion';
import {DEMO} from './demo/video';
import {IKLAN} from './iklan/video';

// Every video in the project. Add one line per video folder.
const VIDEOS = [IKLAN, DEMO];

export const Root = () => (
  <>
    {VIDEOS.map(v => <Composition key={v.id} {...v}/>)}
  </>
);
