import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Parts Search Agent',
  description: 'Search and scan websites for part names and numbers',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          {children}
        </div>
      </body>
    </html>
  );
}
