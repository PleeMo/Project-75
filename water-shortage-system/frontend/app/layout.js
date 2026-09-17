import "./globals.css";

export const metadata = {
  title: "WaterGuard | Shortage Early Warning",
  description: "Water shortage early-warning dashboard",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
