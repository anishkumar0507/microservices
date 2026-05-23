// Minimal root layout. The user-facing pages are served as static HTML from
// /public via rewrites (see next.config.js), so this layout is only the
// App Router scaffold for the /api route handlers — it never renders UI.
export const metadata = {
  title: 'The Doc Mirror',
  description: 'Patient Visibility Score for US doctors',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
