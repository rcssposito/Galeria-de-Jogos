import { ShelfApp } from "@/components/ShelfApp";
import { isAuthenticatedRequest, isPasswordRequired } from "@/lib/auth";
import { loadLibrary } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [library, passwordRequired, authenticated] = await Promise.all([
    loadLibrary(),
    Promise.resolve(isPasswordRequired()),
    isAuthenticatedRequest(),
  ]);

  return (
    <ShelfApp
      initialLibrary={library}
      initialPasswordRequired={passwordRequired}
      initialAuthenticated={authenticated}
    />
  );
}
