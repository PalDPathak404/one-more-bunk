import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import Phaser from 'phaser';
import { CampusScene, type CampusSceneProps } from './CampusScene';
import type { BellDestination } from '../logic/types';

export interface PhaserCanvasHandle {
  startWalk: (destination: BellDestination) => void;
  resetStudent: () => void;
}

interface PhaserCanvasProps {
  sceneProps: CampusSceneProps;
  onSelectDestination: (destination: BellDestination) => void;
  onWalkComplete: (destination: BellDestination) => void;
}

export const PhaserCanvas = forwardRef<PhaserCanvasHandle, PhaserCanvasProps>(
  function PhaserCanvas({ sceneProps, onSelectDestination, onWalkComplete }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const gameRef = useRef<Phaser.Game | null>(null);
    const sceneRef = useRef<CampusScene | null>(null);
    const callbacksRef = useRef({ onSelectDestination, onWalkComplete });

    callbacksRef.current = { onSelectDestination, onWalkComplete };

    useImperativeHandle(ref, () => ({
      startWalk: (destination: BellDestination) => {
        sceneRef.current?.startWalk(destination);
      },
      resetStudent: () => {
        sceneRef.current?.resetStudentToHostel();
      },
    }));

    useEffect(() => {
      if (!containerRef.current || gameRef.current) return;

      const scene = new CampusScene(sceneProps, {
        onSelectDestination: (dest) => callbacksRef.current.onSelectDestination(dest),
        onWalkComplete: (dest) => callbacksRef.current.onWalkComplete(dest),
      });
      sceneRef.current = scene;

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        width: 960,
        height: 540,
        backgroundColor: '#d8e6c8',
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        scene: [scene],
        banner: false,
        audio: {
          noAudio: true,
        },
      });

      gameRef.current = game;

      return () => {
        game.destroy(true);
        gameRef.current = null;
        sceneRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      if (sceneRef.current && sceneRef.current.sys?.isActive()) {
        sceneRef.current.syncState(sceneProps);
      }
    }, [sceneProps]);

    return (
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center overflow-hidden rounded-xl border border-[#d8d1c4] bg-[#d8e6c8] shadow-sm"
        aria-label="Interactive campus map"
      />
    );
  }
);
