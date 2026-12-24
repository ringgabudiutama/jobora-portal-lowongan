import { getSession } from "@/lib/auth";
import NavbarClient from "@/components/NavbarClient";

export default async function Navbar() {
  const session = await getSession();
  return (
    <NavbarClient
      user={session ? { name: session.name, email: session.email, role: session.role } : null}
    />
  );
}
