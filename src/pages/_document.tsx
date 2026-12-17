import { Head, Html, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="ar" dir="rtl">
      <Head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/images/logo.webp" />
        <meta name="theme-color" content="#11100e" />
        {/* The site is already dark: tells in-app browsers (Facebook/Messenger WebView, Chrome auto-dark) not to darken it again. */}
        <meta name="color-scheme" content="dark" />
        <meta name="supported-color-schemes" content="dark" />
        {/* Dark Reader and similar extensions: leave this already-dark site as designed. */}
        <meta name="darkreader-lock" />
        <meta name="apple-mobile-web-app-title" content="الصابوني" />
        <link rel="preload" href="/fonts/thmanyah/thmanyahsans-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/thmanyah/thmanyahsans-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
