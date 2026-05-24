import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0d1520] px-4 text-center text-[#e8edf5]">
      <h1 className="text-2xl font-semibold text-[#c9a84c]">Accès non autorisé</h1>
      <p className="mt-2 max-w-md text-sm text-[#8fa3bf]">
        Votre rôle ne permet pas d&apos;accéder à cette section. Contactez l&apos;administrateur
        du cabinet si vous pensez qu&apos;il s&apos;agit d&apos;une erreur.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 rounded-lg bg-[#c9a84c] px-4 py-2 text-sm font-semibold text-[#0d1520]"
      >
        Retour au tableau de bord
      </Link>
    </div>
  );
}
