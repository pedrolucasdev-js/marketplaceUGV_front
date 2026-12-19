'use client';

import { Player } from '@remotion/player';
import Image from 'next/image';
import { useCurrentFrame } from 'remotion';

const duration = 180;

function AssetScene() {
  const frame = useCurrentFrame();
  const progress = (1 - Math.cos(frame / duration * Math.PI * 2)) / 2;

  return (
    <div className="relative size-full overflow-hidden bg-violet-100">
      <Image
        src="/avatar-headset.webp"
        alt="Fones lilás para avatar sobre um pedestal"
        fill
        className="object-cover"
        unoptimized
        style={{ transform: `scale(${1 + progress * 0.09})` }}
      />
    </div>
  );
}

export default function LandingAnimation() {
  return (
    <div role="group" aria-label="Prévia de acessório para avatar" className="overflow-hidden rounded-xl">
      <Player
        component={AssetScene}
        compositionWidth={800}
        compositionHeight={640}
        durationInFrames={duration}
        fps={30}
        controls
        showVolumeControls={false}
        className="block aspect-[5/4] w-full"
      />
    </div>
  );
}
