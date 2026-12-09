import './globals.css';
import { Plus_Jakarta_Sans } from 'next/font/google';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

export const metadata = {
  title: 'KaamConnect Admin Dashboard',
  description: 'Operations, KYC Verification, and ₹10 Commission Ledger Control Center',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="font-sans antialiased bg-[#F4F6FA] text-slate-900 selection:bg-indigo-100 selection:text-indigo-700">
        {children}
      </body>
    </html>
  );
}