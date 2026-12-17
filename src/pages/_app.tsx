import type { AppProps } from 'next/app';
import Head from 'next/head';
import { PageTransition } from '../components/page-transition';
import { SiteHeader } from '../components/site-header';
import { LenisProvider } from '../lib/motion/lenis-provider';
import { ShellProvider } from '../lib/shell';
import { AudioPlayerProvider } from '../lib/audio-player';
import '../styles/globals.css';
import '../styles/about.css';
import '../styles/library.css';
import '../styles/fatwas.css';
import '../styles/audio.css';
import '../styles/video.css';
import '../styles/digital-index.css';
import '../styles/contact.css';
import '../styles/footer.css';
import '../styles/store.css';
import '../styles/contact-page.css';
import '../styles/about-page.css';
import '../styles/audio-page.css';
import '../styles/player.css';
import '../styles/activities-page.css';
import '../styles/fatwas-page.css';
import '../styles/collections-page.css';
import '../styles/system.css';
import '../styles/shell.css';
import '../styles/reader.css';

export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <LenisProvider>
      <Head>
        {/* viewport-fit=cover turns on env(safe-area-inset-*), which the audio dock and reader already use (ios-hig-design). */}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <ShellProvider><AudioPlayerProvider>
        {/* The reader is a full-screen room of its own, with its own bar. */}
        {router.pathname !== '/books/[slug]/read' && <SiteHeader />}
        <PageTransition routeKey={router.pathname}>
          <Component {...pageProps} />
        </PageTransition>
      </AudioPlayerProvider></ShellProvider>
    </LenisProvider>
  );
}
