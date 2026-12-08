import "./globals.css";

export const metadata = {
  title: "Depósito | Control de inventario",
  description: "Gestión clara y confiable del inventario de tu depósito.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
