import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';

export const metadata: Metadata = {
  title: 'IntellieX Jewellery CRM & ERP — Enterprise SaaS Platform',
  description:
    'Full-featured Jewellery Retail CRM, POS Billing, Live Bullion Rates, HUID Hallmarking, Inventory, Repairs, and WhatsApp Automation SaaS by IntellieX Softwares.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-gold-200">
        <AuthProvider>
          <div className="flex min-h-screen">
            {/* Sidebar */}
            <div className="no-print">
              <Sidebar />
            </div>

            {/* Main Content Pane */}
            <div className="flex-1 flex flex-col md:pl-64 transition-all duration-300">
              <div className="no-print">
                <Header />
              </div>
              <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
                {children}
              </main>
            </div>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
