"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createRequestAction } from "@/actions/requests";
import { Card, FormMessage, Input, Label, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export function RequestForm({
  packageId,
  defaultName,
  defaultEmail,
  defaultPhone,
}: {
  packageId: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
}) {
  const [state, action] = useActionState(createRequestAction, {});

  if (state.success) {
    return (
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
          ✓
        </div>
        <h2 className="mt-4 text-xl font-semibold text-slate-900">
          Pedido enviado!
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Recebemos o seu pedido. O administrador irá contactá-lo para concluir o
          pagamento e activar o seu acesso.
        </p>
        <div className="mt-6">
          <Link href="/dashboard" className="font-medium text-sky-600 hover:underline">
            Ir para a minha área
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-8">
      <form action={action} className="space-y-4">
        <input type="hidden" name="packageId" value={packageId} />
        <div>
          <Label htmlFor="fullName">Nome completo</Label>
          <Input id="fullName" name="fullName" required defaultValue={defaultName} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required defaultValue={defaultEmail} />
        </div>
        <div>
          <Label htmlFor="phone">Telefone</Label>
          <Input id="phone" name="phone" required defaultValue={defaultPhone} />
        </div>
        <div>
          <Label htmlFor="message">Mensagem (opcional)</Label>
          <Textarea id="message" name="message" rows={3} />
        </div>

        <FormMessage>{state.error}</FormMessage>

        <SubmitButton className="w-full" pendingText="A enviar...">
          Enviar pedido
        </SubmitButton>
      </form>
    </Card>
  );
}
