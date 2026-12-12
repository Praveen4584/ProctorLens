import "./globals.css";

export const metadata = {
  title: "ProctorLens | Smart Assessment Platform",
  description:
    "Secure, intelligent and transparent online technical assessments with real-time integrity monitoring.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}