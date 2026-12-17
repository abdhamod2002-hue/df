import { useEffect, useRef } from 'react';

export const HERO_SLOGAN = 'خادم كتاب الله وسنة رسوله';

type HeroSloganProps = {
  text?: string;
  onComplete?: () => void;
};

/**
 * The slogan is real text from the first paint (it is often the page's LCP
 * element), revealed as one calm line by CSS as part of the hero entrance.
 */
export function HeroSlogan({ text = HERO_SLOGAN, onComplete }: HeroSloganProps) {
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onCompleteRef.current?.();
  }, []);

  return <p className="hero-slogan">{text}</p>;
}
