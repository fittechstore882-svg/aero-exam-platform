import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/actions/auth";
import { LinkButton } from "@/components/ui";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
            ✈
          </span>
          <span>
            Aero<span className="text-sky-600">Exam</span>
          </span>
        </Link>

        <nav className="flex items-center gap-3 text-sm">
          <Link href="/#planos" className="hidden text-slate-600 hover:text-slate-900 sm:block">
            Planos
          </Link>
          {user ? (
            <>
              {user.role === "ADMIN" ? (
                <Link href="/admin" className="text-slate-600 hover:text-slate-900">
                  Painel admin
                </Link>
              ) : (
                <Link href="/dashboard" className="text-slate-600 hover:text-slate-900">
                  Minha área
                </Link>
              )}
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  Sair
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-slate-600 hover:text-slate-900">
                Entrar
              </Link>
              <LinkButton href="/register">Criar conta</LinkButton>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
