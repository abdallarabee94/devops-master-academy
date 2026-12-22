import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useStore } from './store';

let lastTouch = Date.now();
export const touched = () => { lastTouch = Date.now(); };
const TICK = 15, IDLE = 180;
/** Counts study time only while the screen is in front, the app is active and the phone was touched in the last 3 minutes. */
export function useStudyTimer(alwaysActive = false) {
  const { act } = useStore();
  const focused = useIsFocused();
  const always = useRef(alwaysActive);
  useEffect(() => { always.current = alwaysActive; }, [alwaysActive]);
  useEffect(() => {
    if (!focused) return;
    touched();
    const id = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      if (!always.current && Date.now() - lastTouch > IDLE * 1000) return;
      void act((r) => r.addStudy(TICK));
    }, TICK * 1000);
    return () => clearInterval(id);
  }, [focused, act]);
}
