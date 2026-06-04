"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { requestSchema } from "@/lib/validation";

export type RequestState = { error?: string; success?: boolean };

export async function createRequestAction(
  _prev: RequestState,
  formData: FormData,
): Promise<RequestState> {
  const parsed = requestSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    packageId: formData.get("packageId"),
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const pkg = await prisma.package.findUnique({
    where: { id: parsed.data.packageId },
    select: { id: true, licenseId: true, license: { select: { specialtyId: true } } },
  });
  if (!pkg) {
    return { error: "Pacote não encontrado." };
  }

  const session = await getSession();

  await prisma.packageRequest.create({
    data: {
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      message: parsed.data.message,
      packageId: pkg.id,
      licenseId: pkg.licenseId,
      specialtyId: pkg.license.specialtyId,
      userId: session?.userId,
    },
  });

  return { success: true };
}
