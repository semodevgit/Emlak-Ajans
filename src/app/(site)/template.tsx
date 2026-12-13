/* Her sayfa geçişinde yeniden kurulur: giriş animasyonu (.page) tekrar oynar */
export default function PageTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page">{children}</div>;
}
