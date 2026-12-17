import type { Ref } from 'react';
import { archiveChannel, biography, biographyIntro } from '../lib/about';
import { IS_YOUTUBE_CHANNEL_CONFIGURED, YOUTUBE_CHANNEL_URL } from '../lib/video-config';
import { Icon } from './icon';

export function BiographySheet({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const channelHref = IS_YOUTUBE_CHANNEL_CONFIGURED && YOUTUBE_CHANNEL_URL ? YOUTUBE_CHANNEL_URL : archiveChannel;
  const channelLabel = IS_YOUTUBE_CHANNEL_CONFIGURED && YOUTUBE_CHANNEL_URL
    ? 'القناة الرسمية للشيخ على يوتيوب'
    : 'مصدر التسجيل الأرشيفي على يوتيوب';

  return (
    <dialog ref={ref} className="biography-sheet" aria-labelledby="biography-title"
      onClick={(event) => { if (event.currentTarget === event.target) event.currentTarget.close(); }}
    >
      <article className="biography-paper">
        <header className="biography-sheet-bar">
          <p>السيرة والمسيرة العلمية</p>
          <button type="button" aria-label="إغلاق السيرة" onClick={(event) => event.currentTarget.closest('dialog')?.close()}><Icon name="close" /></button>
        </header>
        <div className="biography-content">
          <h2 id="biography-title">محمد علي الصابوني</h2>
          <p className="biography-dates">١٣٤٩–١٤٤٢هـ · ١٩٣٠–٢٠٢١م</p>
          <p className="biography-intro">{biographyIntro}</p>
          <ol className="biography-timeline">
            {biography.map(([date, title, summary]) => (
              <li key={title}>
                <p className="biography-date">{date}</p>
                <div><h3>{title}</h3><p>{summary}</p></div>
              </li>
            ))}
          </ol>
          <p className="biography-source">المصدر: الموسوعة الحرة ويكيبيديا، بتصرف يسير</p>
          <a className="biography-channel" href={channelHref} target="_blank" rel="noopener noreferrer">
            {channelLabel} <Icon name="external" />
          </a>
        </div>
      </article>
    </dialog>
  );
}
