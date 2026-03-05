import type { Metadata } from 'next';
import { Inter, Lora } from 'next/font/google';
import { COMPANY_NAME } from '@/config/agent';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
});

export const metadata: Metadata = {
  title: `${COMPANY_NAME} — AI Voice Agent`,
  description:
    'Talk to our AI voice agent. Ask about AI voice agents, chatbots, custom software, or book a free discovery call.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${lora.variable} font-sans antialiased bg-gray-950 text-gray-100`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
