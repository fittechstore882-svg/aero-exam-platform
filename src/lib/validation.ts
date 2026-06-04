import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Indique o seu nome completo."),
  email: z.string().trim().toLowerCase().email("Email inválido."),
  phone: z.string().trim().optional(),
  password: z.string().min(6, "A palavra-passe deve ter pelo menos 6 caracteres."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email inválido."),
  password: z.string().min(1, "Indique a palavra-passe."),
});

export const requestSchema = z.object({
  fullName: z.string().trim().min(2, "Indique o nome completo."),
  email: z.string().trim().toLowerCase().email("Email inválido."),
  phone: z.string().trim().min(6, "Indique um telefone válido."),
  specialtyId: z.string().optional(),
  licenseId: z.string().optional(),
  packageId: z.string().min(1, "Seleccione um pacote."),
  message: z.string().trim().optional(),
});
