"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PuyoEngine } from "@/lib/puyo/engine";
import { AudioController, SfxName } from "@/lib/puyo/audio";
import { GameEvent } from "@/lib/puyo/types";

export function usePuyoGame() {
  const [engine] = useState(() => new PuyoEngine());
  const [audio] = useState(() => new AudioController());
  const [muted, setMuted] = useState(false);

  useEffect(() => () => engine.dispose(), [engine]);
  useEffect(() => () => audio.dispose(), [audio]);

  useEffect(() => {
    return audio.subscribe((m) => setMuted(m));
  }, [audio]);

  const state = useSyncExternalStore(
    engine.subscribe,
    engine.getSnapshot,
    engine.getSnapshot,
  );

  useEffect(() => {
    return engine.onEvent((ev: GameEvent) => {
      const sfxMap: Record<GameEvent["type"], SfxName | null> = {
        move: "move",
        rotate: "rotate",
        lock: "lock",
        pop: "pop",
        levelup: "levelup",
        gameover: "gameover",
      };
      const name = sfxMap[ev.type];
      if (!name) return;
      const intensity = ev.type === "pop" ? ev.chain : ev.type === "levelup" ? ev.level : 1;
      audio.playSfx(name, intensity);
    });
  }, [engine, audio]);

  useEffect(() => {
    let firstGestureDone = false;
    const ensureAudio = () => {
      if (firstGestureDone) return;
      firstGestureDone = true;
      void audio.ensure().then(() => {
        audio.startBgm();
      });
    };
    const onKey = (e: KeyboardEvent) => {
      ensureAudio();
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          engine.move(-1);
          break;
        case "ArrowRight":
          e.preventDefault();
          engine.move(1);
          break;
        case "ArrowUp":
        case "x":
        case "X":
          if (e.repeat) return;
          e.preventDefault();
          engine.rotate(1);
          break;
        case "z":
        case "Z":
          if (e.repeat) return;
          e.preventDefault();
          engine.rotate(-1);
          break;
        case "ArrowDown":
          e.preventDefault();
          engine.softDrop(true);
          break;
        case " ":
          if (e.repeat) return;
          e.preventDefault();
          engine.hardDrop();
          break;
        case "p":
        case "P":
          if (e.repeat) return;
          e.preventDefault();
          engine.togglePause();
          break;
        case "r":
        case "R":
          if (e.repeat) return;
          e.preventDefault();
          engine.reset();
          break;
        case "m":
        case "M":
          if (e.repeat) return;
          e.preventDefault();
          audio.toggleMuted();
          break;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") engine.softDrop(false);
    };
    const releaseSoftDrop = () => engine.softDrop(false);
    const onVisibility = () => {
      if (document.visibilityState !== "visible") releaseSoftDrop();
    };
    const onPointerDown = () => ensureAudio();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseSoftDrop);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", releaseSoftDrop);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [engine, audio]);

  return {
    state,
    muted,
    actions: {
      move: engine.move,
      rotate: engine.rotate,
      softDrop: engine.softDrop,
      hardDrop: engine.hardDrop,
      togglePause: engine.togglePause,
      reset: engine.reset,
      toggleMute: audio.toggleMuted,
    },
  };
}
