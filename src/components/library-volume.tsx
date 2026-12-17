import Image from 'next/image';
import { memo, type CSSProperties } from 'react';
import { coverSrc, type Book } from '../lib/books';

const shelfEditions = new Set([
  'rawai-al-bayan',
  'mukhtasar-tafsir-ibn-kathir',
  'mukhtasar-tafsir-al-tabari',
  'al-tafsir-al-wadih-al-muyassar',
  'al-tibyan-fi-ulum-al-quran',
  'harakat-al-ard',
  'fath-al-rahman',
  'al-sunnah-al-nabawiyyah',
  'sharh-riyad-al-salihin',
  'mawsuat-al-fiqh-al-muyassar',
  'al-nubuwwa-wal-anbiya',
]);

export const shelfTurnDegrees = 85;

export function shelfVolumeRotation(turn: number) {
  return `rotateZ(${-4.5 * turn}deg) rotateX(${3 * turn}deg) rotateY(${shelfTurnDegrees * turn}deg)`;
}

function Ornament() {
  return (
    <svg viewBox="0 0 40 40" className="volume-ornament" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <rect x="9" y="9" width="22" height="22" rx="1" />
        <rect x="9" y="9" width="22" height="22" rx="1" transform="rotate(45 20 20)" />
      </g>
      <circle cx="20" cy="20" r="2.6" fill="currentColor" />
    </svg>
  );
}

export const Volume = memo(function Volume({ book }: { book: Book }) {
  const cover = shelfEditions.has(book.slug) ? `/images/books/shelf/${book.slug}.webp` : coverSrc(book);

  return (
    <div className="library-volume" aria-hidden="true" style={{ '--cloth': book.cloth } as CSSProperties}>
      <div className="volume-face volume-spine volume-cloth">
        <div className="spine-rules top" />
        <Ornament />
        <div className="spine-title"><span>{book.title}</span></div>
        <span className="spine-author">الصابوني</span>
        <div className="spine-rules bottom" />
        <span className="volume-shade volume-shade-spine" />
      </div>
      <div className="volume-face volume-front volume-cloth">
        {cover ? (
          <Image className="volume-cover-image" src={cover} alt="" fill unoptimized draggable={false} />
        ) : (
          <span className="volume-cover-label">{book.title}</span>
        )}
        <span className="volume-shade volume-shade-front" />
      </div>
      <div className="volume-face volume-back volume-cloth" />
      <div className="volume-face volume-fore volume-pages" />
      <div className="volume-face volume-top volume-pages" />
      <div className="volume-face volume-bottom volume-pages" />
    </div>
  );
});

