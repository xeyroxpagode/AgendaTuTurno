import Link from "next/link";

export default function AccountAreaLayout({children}:{children:React.ReactNode}){
  return <><nav className="staff-section-nav" aria-label="Volver a herramientas y cuenta"><Link className="button ghost" href="/mas">Volver a Más</Link></nav>{children}</>;
}
