import Image from 'next/image';
import Link from 'next/link';
import { digitalIndexRows } from '../lib/digital-index';
import { Icon } from './icon';

export function DigitalIndexSection() {
  return (
    <section id="digital-index" dir="rtl" lang="ar" className="digital-index" aria-labelledby="digital-index-title">
      <div className="digital-index-room">
        <h2 id="digital-index-title">الفهرس الرقمي</h2>
        <nav aria-labelledby="digital-index-title">
          <ol className="digital-index-list">
            {digitalIndexRows.map((row) => {
              const linkContent = <>{row.linkLabel}<Icon name="arrow" /></>;
              return (
                <li className="digital-index-row" key={row.id}>
                  <article className="digital-index-panel">
                    <div className="digital-index-copy">
                      {/* While the panels stack, only this heading of an earlier panel stays visible: it leads there too. */}
                      <h3>{row.href.startsWith('#')
                        ? <a className="digital-index-heading-link" href={row.href} tabIndex={-1}>{row.title}</a>
                        : <Link className="digital-index-heading-link" href={row.href} tabIndex={-1}>{row.title}</Link>}</h3>
                      <div className="digital-index-details">
                        <p>{row.description}</p>
                        {row.href.startsWith('#') ? (
                          <a className="digital-index-link" href={row.href}>{linkContent}</a>
                        ) : (
                          <Link className="digital-index-link" href={row.href}>{linkContent}</Link>
                        )}
                      </div>
                    </div>
                    <div className="digital-index-media">
                      <Image
                        className="digital-index-photo"
                        src={row.image}
                        alt={row.imageAlt}
                        fill
                        sizes="(max-width: 767px) 90vw, (max-width: 1622px) 45vw, 730px"
                        style={{ objectPosition: row.objectPosition }}
                      />
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}
