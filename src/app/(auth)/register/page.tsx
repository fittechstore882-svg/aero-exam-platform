"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction } from "@/actions/auth";
import { Card, FormMessage, Input, Label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export default function RegisterPage() {
  const [state, action] = useActionState(registerAction, {});

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-8">
        <h1 className="text-2xl font-bold text-slate-900">Criar conta</h1>
        <p className="mt-1 text-sm text-slate-500">
          O registo é gratuito. O acesso aos conteúdos é activado após confirmação
          de pagamento.
        </p>

        <form action={action} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="name">Nome completo</Label>
            <Input id="name" name="name" required autoComplete="name" />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="phone">Telefone (opcional)</Label>
            <Input id="phone" name="phone" autoComplete="tel" />
          </div>
          <div>
            <Label htmlFor="password">Palavra-passe</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="new-password"
            />
          </div>

          <FormMessage>{state.error}</FormMessage>

          <SubmitButton className="w-full" pendingText="A criar conta...">
            Criar conta
          </SubmitButton>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Já tem conta?{" "}
          <Link href="/login" className="font-medium text-sky-600 hover:underline">
            Entrar
          </Link>
        </p>
      </Card>
    </div>
  );
}
