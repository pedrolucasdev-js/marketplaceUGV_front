'use client';

import { useEffect } from 'react';


export function CleanConsole() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const originalLog = console.log;
      const originalInfo = console.info;
      const originalDebug = console.debug;
      const originalTrace = console.trace;

      console.log = () => { };
      console.info = () => { };
      console.debug = () => { };
      console.trace = () => { };

      return () => {
        console.log = originalLog;
        console.info = originalInfo;
        console.debug = originalDebug;
        console.trace = originalTrace;
      };
    }
  }, []);

  return null;
}
