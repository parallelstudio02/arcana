import Journal from "@/components/journal";
import { getJournalUser, isConfigured } from "@/lib/auth";
import AuthScreen from "@/components/auth-screen";
export const dynamic = "force-dynamic";
export default async function Home() {
  const user = await getJournalUser();
  if (!user)
    return (
      <AuthScreen
        configured={await isConfigured()}
        localPreview={process.env.NODE_ENV === "development"}
      />
    );
  return (
    <Journal
      signedIn={!!user}
      username={user.username}
      localPreview={process.env.NODE_ENV === "development"}
    />
  );
}
