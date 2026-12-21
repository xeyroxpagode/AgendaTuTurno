// CL24 · Cuenta y seguridad del Cliente: superficie privada, nunca indexable.
export const metadata = { robots: { index: false, follow: false } };

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return children;
}
