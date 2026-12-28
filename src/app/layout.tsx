import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Head from 'next/head';
import Footer from '@/components/footer';
import { OfflineSupport } from '@/components/offline';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Pertolo',
  description: 'Play games with your friends!',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-black">
      <Head>
        <meta name="theme-color" content="black" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </Head>
      <body className={`${inter.className} bg-black`}>
        <Toaster position="top-left" toastOptions={{ duration: 3000 }} />
        <OfflineSupport />
        {children}
        <Footer className="h-8" />
      </body>
    </html>
  );
}
